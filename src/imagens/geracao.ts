import { randomBytes } from "node:crypto";
import path from "node:path";
import { toFile } from "openai";
import type { ImageEditParamsNonStreaming, ImageGenerateParamsNonStreaming } from "openai/resources/images";
import sharp from "sharp";
import { z } from "zod";
import { carimbo, criarArquivoNovo, existe, lerJson, sha256Arquivo } from "../arquivos";
import { dirContainer, dirMarca, exibir, localizarArquivo, resolverDentro, type RefContainer } from "../caminhos";
import { configGeracao, FormatoImagem, Qualidade, Tamanho } from "../config";
import { ErroStudio } from "../erros";
import { lerManifesto } from "../manifesto";
import { classificarFalha, criarClienteOpenAI, type ClienteImagens, type FalhaClassificada } from "./cliente";
import {
  anexarRegistro,
  calcularCusto,
  estimarCusto,
  lerRegistros,
  somar,
  todosOsRegistros,
  type RegistroGeracao,
  type Uso,
} from "./registro";

/** Arquivo JSON que descreve uma geração (fica em prompts/ da publicação ou assets/prompts/ do container). */
export const SpecGeracao = z.object({
  nome: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use letras minúsculas, números e hífens"),
  objetivo: z.string().min(3),
  perfil: z.string().optional(),
  prompt: z.string().min(10).max(30000),
  /** Imagem a editar (variação/edição). Caminhos relativos ao container; "marca:…" relativo à marca. */
  base: z.object({ arquivo: z.string(), mascara: z.string().optional() }).optional(),
  referencias: z
    .array(z.object({ arquivo: z.string(), finalidade: z.string().min(3), origem: z.string().optional() }))
    .max(15)
    .default([]),
  n: z.number().int().min(1).max(10).default(1),
  modelo: z.string().optional(),
  qualidade: Qualidade.optional(),
  tamanho: Tamanho.optional(),
  formatoSaida: FormatoImagem.optional(),
  fundo: z.enum(["auto", "opaque", "transparent"]).default("auto"),
  /** Por padrão a imagem não leva texto: títulos, textos e logos são aplicados no HTML/CSS. */
  permitirTexto: z.boolean().default(false),
});
export type SpecGeracao = z.infer<typeof SpecGeracao>;

export const INSTRUCAO_SEM_TEXTO =
  "Do not render any text, letters, numbers, logos, signage or watermarks anywhere in the image; leave clean areas for typography added later.";

export interface OpcoesGeracao {
  /** Sem isto, é sempre simulação. */
  executar?: boolean;
  /** Necessário quando n passa de limites.imagensPorExecucao. */
  loteAutorizado?: boolean;
  /** Injeção para testes; em produção é o cliente OpenAI real. */
  cliente?: ClienteImagens;
  esperar?: (ms: number) => Promise<void>;
}

export interface ResultadoGeracao {
  modo: "simulacao" | "real";
  registro: RegistroGeracao;
  arquivos: string[];
  avisos: string[];
  requisicao: Record<string, unknown>;
  falha?: FalhaClassificada;
}

interface Entrada {
  papel: "base" | "mascara" | "referencia";
  original: string;
  finalidade: string;
  origem: string | null;
  sha256: string;
  dados: Buffer;
  nomeEnvio: string;
  tipo: string;
  dimensoes: string;
}

function resolverArquivo(ref: RefContainer, relativo: string): string {
  return relativo.startsWith("marca:")
    ? resolverDentro(dirMarca(ref.marca), relativo.slice("marca:".length))
    : resolverDentro(dirContainer(ref), relativo);
}

/** Lê e reduz (sem alterar o original) uma imagem de entrada. Base e máscara saem em PNG com as mesmas dimensões. */
async function prepararEntrada(
  ref: RefContainer,
  papel: Entrada["papel"],
  relativo: string,
  finalidade: string,
  origem: string | null,
  ladoMaximo: number,
): Promise<Entrada> {
  const arquivo = resolverArquivo(ref, relativo);
  if (!(await existe(arquivo))) throw new ErroStudio(`Imagem de entrada não encontrada: ${relativo} (${exibir(arquivo)})`);
  const imagem = sharp(arquivo).rotate();
  const meta = await imagem.metadata().catch(() => {
    throw new ErroStudio(`Não consegui ler a imagem ${relativo}. Use PNG, JPG ou WebP.`);
  });
  if (papel === "mascara" && !meta.hasAlpha) {
    throw new ErroStudio(`A máscara ${relativo} precisa ter canal alfa (áreas transparentes = onde editar).`);
  }
  const reduzida = imagem.resize({ width: ladoMaximo, height: ladoMaximo, fit: "inside", withoutEnlargement: true });
  const png = papel !== "referencia";
  const { data, info } = await (png ? reduzida.png() : reduzida.jpeg({ quality: 92 })).toBuffer({ resolveWithObject: true });
  const extensao = png ? "png" : "jpg";
  return {
    papel,
    original: relativo,
    finalidade,
    origem,
    sha256: await sha256Arquivo(arquivo),
    dados: data,
    nomeEnvio: `${papel}-${path.basename(arquivo, path.extname(arquivo))}.${extensao}`,
    tipo: png ? "image/png" : "image/jpeg",
    dimensoes: `${info.width}x${info.height}`,
  };
}

/** Marcador cinza com os dados da simulação. Renderizado uma vez por execução (texto em SVG é lento). */
async function placeholder(tamanho: string, linhas: string[]): Promise<Buffer> {
  const [l, a] = tamanho === "auto" ? [1024, 1536] : tamanho.split("x").map(Number) as [number, number];
  const largura = Math.min(l, 2048);
  const altura = Math.min(a, 2048);
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const texto = linhas
    .map((t, i) => `<text x="50%" y="${44 + i * 4}%" font-size="${i === 0 ? 64 : 26}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" fill="#2b2b2b">${esc(t)}</text>`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}">
<defs><pattern id="h" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="28" height="28" fill="#cfcfcb"/><rect width="14" height="28" fill="#c4c4bf"/></pattern></defs>
<rect width="100%" height="100%" fill="url(#h)"/><rect x="6%" y="36%" width="88%" height="${12 + linhas.length * 4}%" fill="#ecece8"/>${texto}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

function extrairUso(resposta: { usage?: { input_tokens: number; input_tokens_details?: { image_tokens: number; text_tokens: number }; output_tokens: number; output_tokens_details?: { image_tokens: number }; total_tokens: number } }): Uso | null {
  const u = resposta.usage;
  if (!u) return null;
  return {
    entradaTexto: u.input_tokens_details?.text_tokens ?? u.input_tokens,
    entradaImagem: u.input_tokens_details?.image_tokens ?? 0,
    saidaImagem: u.output_tokens_details?.image_tokens ?? u.output_tokens,
    total: u.total_tokens,
  };
}

const esperaPadrao = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

/**
 * Executa (ou simula) uma geração descrita por um spec.
 * Ordem das proteções: spec válido → entradas existentes → limite por execução → orçamento da campanha → orçamento global.
 */
export async function gerarImagens(caminhoSpec: string, opcoes: OpcoesGeracao = {}): Promise<ResultadoGeracao> {
  const specAbs = path.resolve(caminhoSpec);
  const { ref, publicacao } = localizarArquivo(specAbs);
  const spec = await lerJson(specAbs, SpecGeracao);
  const config = await configGeracao();
  const manifesto = await lerManifesto(ref);
  if (publicacao && !manifesto.publicacoes.some((p) => p.id === publicacao)) {
    throw new ErroStudio(`O spec está numa pasta de publicação que não consta no manifesto: ${publicacao}`);
  }
  const avisos: string[] = [];

  const nomePerfil = spec.perfil ?? config.perfilPadrao;
  const perfil = config.perfis[nomePerfil];
  if (!perfil) throw new ErroStudio(`Perfil "${nomePerfil}" não existe.`, `Perfis: ${Object.keys(config.perfis).join(", ")}.`);
  const modelo = spec.modelo ?? perfil.modelo;
  const qualidade = spec.qualidade ?? perfil.qualidade;
  const tamanho = spec.tamanho ?? perfil.tamanho;
  const formatoSaida = spec.formatoSaida ?? perfil.formatoSaida;
  if (spec.fundo === "transparent" && formatoSaida === "jpeg") throw new ErroStudio("Fundo transparente exige formatoSaida png ou webp.");

  const { limites } = config;
  if (spec.n > limites.imagensPorExecucaoMaximo) {
    throw new ErroStudio(`n = ${spec.n} passa do teto de ${limites.imagensPorExecucaoMaximo} imagens por execução.`);
  }
  if (spec.n > limites.imagensPorExecucao && !opcoes.loteAutorizado) {
    throw new ErroStudio(
      `n = ${spec.n} passa do limite de ${limites.imagensPorExecucao} imagens por execução.`,
      "Lotes maiores exigem autorização explícita do usuário e a flag --lote-autorizado.",
    );
  }

  // Entradas
  const entradas: Entrada[] = [];
  const lado = config.referencias.ladoMaximoPx;
  if (spec.base) {
    entradas.push(await prepararEntrada(ref, "base", spec.base.arquivo, "imagem a editar", null, lado));
  }
  for (const r of spec.referencias) {
    entradas.push(await prepararEntrada(ref, "referencia", r.arquivo, r.finalidade, r.origem ?? null, lado));
  }
  let mascara: Entrada | null = null;
  if (spec.base?.mascara) {
    mascara = await prepararEntrada(ref, "mascara", spec.base.mascara, "máscara de edição", null, lado);
    if (mascara.dimensoes !== entradas[0]!.dimensoes) {
      throw new ErroStudio(`A máscara (${mascara.dimensoes}) precisa ter as mesmas dimensões da imagem-base (${entradas[0]!.dimensoes}).`);
    }
  }
  if (entradas.length > 16) throw new ErroStudio("A API aceita no máximo 16 imagens de entrada por edição.");
  for (const e of entradas.filter((e) => e.papel === "referencia" && !e.origem)) {
    avisos.push(`referência ${e.original} sem "origem" registrada — informe de onde veio e se é só inspiração`);
  }
  const operacao: "gerar" | "editar" = entradas.length ? "editar" : "gerar";
  const prompt = spec.permitirTexto ? spec.prompt.trim() : `${spec.prompt.trim()}\n\n${INSTRUCAO_SEM_TEXTO}`;

  // Orçamento
  const historicoGlobal = (await todosOsRegistros()).map((x) => x.registro);
  const estimativa = estimarCusto(config, historicoGlobal, { modelo, qualidade, tamanho, n: spec.n, entradas: entradas.length });
  const gastoContainer = somar(await lerRegistros(ref));
  const gastoGlobal = somar(historicoGlobal);
  const limiteContainer = manifesto.orcamento.limiteUSD;
  if (gastoContainer + estimativa.valorUSD > limiteContainer) {
    throw new ErroStudio(
      `Orçamento de ${manifesto.nome} insuficiente: registrado US$ ${gastoContainer.toFixed(2)} + estimativa US$ ${estimativa.valorUSD.toFixed(2)} > limite US$ ${limiteContainer.toFixed(2)}.`,
      "Para aumentar, o usuário precisa autorizar e ajustar orcamento.limiteUSD no manifesto.json.",
    );
  }
  if (gastoGlobal + estimativa.valorUSD > limites.orcamentoGlobalUSD) {
    throw new ErroStudio(
      `Orçamento global insuficiente: registrado US$ ${gastoGlobal.toFixed(2)} + estimativa US$ ${estimativa.valorUSD.toFixed(2)} > limite US$ ${limites.orcamentoGlobalUSD.toFixed(2)}.`,
      "O limite global fica em config/geracao.json (limites.orcamentoGlobalUSD).",
    );
  }
  const uso = ((gastoContainer + estimativa.valorUSD) / limiteContainer) * 100;
  if (uso >= limites.alertaPercentual) avisos.push(`após esta execução, ${uso.toFixed(0)}% do orçamento de ${manifesto.nome} estará comprometido`);

  // Destino e requisição
  const destinoDir = publicacao
    ? path.join(dirContainer(ref), manifesto.publicacoes.find((p) => p.id === publicacao)!.caminho, "imagens")
    : path.join(dirContainer(ref), "assets", "rascunhos");
  const instante = carimbo();
  const id = `g-${instante}-${randomBytes(3).toString("hex")}`;
  const parametros = {
    model: modelo,
    prompt,
    n: spec.n,
    size: tamanho,
    quality: qualidade,
    background: spec.fundo,
    output_format: formatoSaida,
  } as const;
  const requisicao: Record<string, unknown> = {
    endpoint: operacao === "gerar" ? "images.generate" : "images.edit",
    ...parametros,
    ...(entradas.length ? { image: entradas.map((e) => `${e.original} → ${e.nomeEnvio} (${e.dimensoes})`) } : {}),
    ...(mascara ? { mask: `${mascara.original} (${mascara.dimensoes})` } : {}),
  };

  const registroBase: Omit<RegistroGeracao, "modo" | "status" | "saidas" | "uso" | "custoCalculadoUSD" | "baseCusto" | "tentativas" | "requestId" | "erro" | "falhasAnteriores" | "duracaoMs"> = {
    id,
    em: new Date().toISOString(),
    operacao,
    spec: path.relative(dirContainer(ref), specAbs).split(path.sep).join("/"),
    publicacao,
    perfil: nomePerfil,
    modelo,
    qualidade,
    tamanho,
    n: spec.n,
    fundo: spec.fundo,
    formatoSaida,
    prompt,
    referencias: [...entradas, ...(mascara ? [mascara] : [])].map((e) => ({
      arquivo: e.original,
      papel: e.papel,
      finalidade: e.finalidade,
      origem: e.origem,
      sha256: e.sha256,
      enviadoComo: `${e.nomeEnvio} ${e.dimensoes}`,
    })),
    estimativaUSD: Number(estimativa.valorUSD.toFixed(4)),
    baseEstimativa: estimativa.base,
  };
  const relativo = (a: string) => path.relative(dirContainer(ref), a).split(path.sep).join("/");

  if (!opcoes.executar) {
    const arquivos: string[] = [];
    const marcador = await placeholder(tamanho, [
      "SIMULAÇÃO",
      `${spec.nome} — ${spec.n} imagem(ns)`,
      `${modelo} · ${qualidade} · ${tamanho}`,
      `estimativa US$ ${estimativa.valorUSD.toFixed(2)} · nenhuma chamada à API`,
    ]);
    for (let i = 1; i <= spec.n; i++) {
      const arquivo = path.join(destinoDir, `${spec.nome}-${instante}-${i}.simulacao.png`);
      await criarArquivoNovo(arquivo, marcador);
      arquivos.push(arquivo);
    }
    const registro: RegistroGeracao = {
      ...registroBase,
      modo: "simulacao",
      status: "simulado",
      saidas: arquivos.map(relativo),
      uso: null,
      custoCalculadoUSD: null,
      baseCusto: null,
      tentativas: 0,
      requestId: null,
      erro: null,
      falhasAnteriores: [],
      duracaoMs: 0,
    };
    await anexarRegistro(ref, registro);
    return { modo: "simulacao", registro, arquivos, avisos, requisicao };
  }

  // Chamada real
  const cliente = opcoes.cliente ?? criarClienteOpenAI(config);
  const esperar = opcoes.esperar ?? esperaPadrao;
  const inicio = Date.now();
  const falhas: FalhaClassificada[] = [];
  let tentativas = 0;
  for (;;) {
    tentativas++;
    try {
      const { resposta, requestId } =
        operacao === "gerar"
          ? await cliente.gerar(parametros satisfies ImageGenerateParamsNonStreaming)
          : await cliente.editar({
              ...parametros,
              image: await Promise.all(entradas.map((e) => toFile(e.dados, e.nomeEnvio, { type: e.tipo }))),
              ...(mascara ? { mask: await toFile(mascara.dados, mascara.nomeEnvio, { type: mascara.tipo }) } : {}),
            } satisfies ImageEditParamsNonStreaming);

      const arquivos: string[] = [];
      for (const [i, imagem] of (resposta.data ?? []).entries()) {
        if (!imagem.b64_json) continue;
        const arquivo = path.join(destinoDir, `${spec.nome}-${instante}-${i + 1}.${formatoSaida === "jpeg" ? "jpg" : formatoSaida}`);
        if (!(await criarArquivoNovo(arquivo, Buffer.from(imagem.b64_json, "base64")))) {
          throw new ErroStudio(`Já existe ${exibir(arquivo)} — nada foi sobrescrito.`);
        }
        arquivos.push(arquivo);
      }
      if (!arquivos.length) avisos.push("a API respondeu sem imagens");
      const usoApi = extrairUso(resposta);
      const custo = usoApi ? calcularCusto(config, modelo, usoApi) : null;
      if (!usoApi) avisos.push("a resposta não trouxe dados de uso; o orçamento local conta a estimativa");
      const registro: RegistroGeracao = {
        ...registroBase,
        modo: "real",
        status: "sucesso",
        saidas: arquivos.map(relativo),
        uso: usoApi,
        custoCalculadoUSD: custo ? Number(custo.valorUSD.toFixed(4)) : null,
        baseCusto: custo?.base ?? null,
        tentativas,
        requestId,
        erro: null,
        falhasAnteriores: falhas.map((f) => ({ tipo: f.tipo, status: f.status, mensagem: f.mensagem })),
        duracaoMs: Date.now() - inicio,
      };
      await anexarRegistro(ref, registro);
      return { modo: "real", registro, arquivos, avisos, requisicao };
    } catch (erro) {
      if (erro instanceof ErroStudio) throw erro;
      const falha = classificarFalha(erro);
      falhas.push(falha);
      if (falha.repetir && tentativas < config.api.tentativas) {
        await esperar(config.api.esperaEntreTentativasSegundos * 1000 * tentativas);
        continue;
      }
      const registro: RegistroGeracao = {
        ...registroBase,
        modo: "real",
        status: "falha",
        saidas: [],
        uso: null,
        custoCalculadoUSD: null,
        baseCusto: null,
        tentativas,
        requestId: null,
        erro: { tipo: falha.tipo, status: falha.status, codigo: falha.codigo, mensagem: falha.mensagem },
        falhasAnteriores: falhas.slice(0, -1).map((f) => ({ tipo: f.tipo, status: f.status, mensagem: f.mensagem })),
        duracaoMs: Date.now() - inicio,
      };
      await anexarRegistro(ref, registro);
      return { modo: "real", registro, arquivos: [], avisos, requisicao, falha };
    }
  }
}
