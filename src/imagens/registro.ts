import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { existe, listarPastas } from "../arquivos";
import { dirContainer, dirMarcas, ID_AVULSOS, type RefContainer } from "../caminhos";
import { precoDoModelo, type ConfigGeracao, type Qualidade } from "../config";

const Uso = z.object({
  entradaTexto: z.number(),
  entradaImagem: z.number(),
  saidaImagem: z.number(),
  total: z.number(),
});
export type Uso = z.infer<typeof Uso>;

export const RegistroGeracao = z.object({
  id: z.string(),
  em: z.string(),
  modo: z.enum(["simulacao", "real"]),
  status: z.enum(["simulado", "sucesso", "falha"]),
  operacao: z.enum(["gerar", "editar"]),
  /** Spec relativo à pasta do container. */
  spec: z.string(),
  publicacao: z.string().nullable(),
  perfil: z.string(),
  modelo: z.string(),
  qualidade: z.string(),
  tamanho: z.string(),
  n: z.number().int(),
  fundo: z.string(),
  formatoSaida: z.string(),
  /** Prompt exatamente como enviado. */
  prompt: z.string(),
  referencias: z.array(
    z.object({
      arquivo: z.string(),
      papel: z.enum(["base", "mascara", "referencia"]),
      finalidade: z.string(),
      origem: z.string().nullable(),
      sha256: z.string(),
      enviadoComo: z.string(),
    }),
  ),
  saidas: z.array(z.string()),
  estimativaUSD: z.number(),
  baseEstimativa: z.string(),
  uso: Uso.nullable(),
  custoCalculadoUSD: z.number().nullable(),
  baseCusto: z.string().nullable(),
  tentativas: z.number().int(),
  requestId: z.string().nullable(),
  erro: z
    .object({ tipo: z.string(), status: z.number().nullable(), codigo: z.string().nullable(), mensagem: z.string() })
    .nullable(),
  falhasAnteriores: z.array(z.object({ tipo: z.string(), status: z.number().nullable(), mensagem: z.string() })).default([]),
  duracaoMs: z.number(),
});
export type RegistroGeracao = z.infer<typeof RegistroGeracao>;

export function caminhoRegistro(ref: RefContainer): string {
  return path.join(dirContainer(ref), "logs", "geracoes.jsonl");
}

export async function lerRegistros(ref: RefContainer): Promise<RegistroGeracao[]> {
  const arquivo = caminhoRegistro(ref);
  if (!(await existe(arquivo))) return [];
  const linhas = (await fs.readFile(arquivo, "utf8")).split("\n").filter((l) => l.trim());
  const registros: RegistroGeracao[] = [];
  for (const linha of linhas) {
    try {
      registros.push(RegistroGeracao.parse(JSON.parse(linha)));
    } catch {
      // Linha corrompida não derruba o controle de consumo; npm run validar aponta o problema.
    }
  }
  return registros;
}

export async function anexarRegistro(ref: RefContainer, registro: RegistroGeracao): Promise<void> {
  const arquivo = caminhoRegistro(ref);
  await fs.mkdir(path.dirname(arquivo), { recursive: true });
  await fs.appendFile(arquivo, JSON.stringify(RegistroGeracao.parse(registro)) + "\n");
}

/** Todos os containers (campanhas e avulsos) que existem em marcas/. */
export async function todosOsContainers(): Promise<RefContainer[]> {
  const refs: RefContainer[] = [];
  for (const marca of await listarPastas(dirMarcas())) {
    if (await existe(path.join(dirMarcas(), marca, "posts-avulsos", "manifesto.json"))) refs.push({ marca, container: ID_AVULSOS });
    for (const campanha of await listarPastas(path.join(dirMarcas(), marca, "campanhas"))) {
      if (await existe(path.join(dirMarcas(), marca, "campanhas", campanha, "manifesto.json"))) refs.push({ marca, container: campanha });
    }
  }
  return refs;
}

export async function todosOsRegistros(): Promise<{ ref: RefContainer; registro: RegistroGeracao }[]> {
  const lista = [];
  for (const ref of await todosOsContainers()) for (const registro of await lerRegistros(ref)) lista.push({ ref, registro });
  return lista;
}

/**
 * Quanto uma execução pesa no orçamento local. Simulações não contam.
 * Falha por timeout/conexão conta a estimativa: a OpenAI pode ter processado (e cobrado) sem responder.
 */
export function custoContabil(r: RegistroGeracao): number {
  if (r.modo === "simulacao") return 0;
  if (r.status === "sucesso") return r.custoCalculadoUSD ?? r.estimativaUSD;
  return r.erro && (r.erro.tipo === "timeout" || r.erro.tipo === "conexao") ? r.estimativaUSD : 0;
}

export function somar(registros: RegistroGeracao[]): number {
  return registros.reduce((total, r) => total + custoContabil(r), 0);
}

export function calcularCusto(config: ConfigGeracao, modelo: string, uso: Uso): { valorUSD: number; base: string } | null {
  const preco = precoDoModelo(config, modelo);
  if (!preco) return null;
  const valorUSD =
    (uso.entradaTexto * preco.textoEntrada + uso.entradaImagem * preco.imagemEntrada + uso.saidaImagem * preco.imagemSaida) / 1_000_000;
  return {
    valorUSD,
    base: `tokens reportados pela API × preços de ${config.precos.consultadoEm} (${config.precos.fonte}) — calculado localmente, não é o valor faturado`,
  };
}

const semData = (modelo: string) => modelo.replace(/-\d{4}-\d{2}-\d{2}$/, "");

export function estimarCusto(
  config: ConfigGeracao,
  historico: RegistroGeracao[],
  p: { modelo: string; qualidade: Qualidade; tamanho: string; n: number; entradas: number },
): { valorUSD: number; base: string } {
  const comparaveis = historico.filter(
    (r) =>
      r.modo === "real" &&
      r.status === "sucesso" &&
      r.custoCalculadoUSD !== null &&
      semData(r.modelo) === semData(p.modelo) &&
      r.qualidade === p.qualidade &&
      r.tamanho === p.tamanho,
  );
  const reservaEntradas = p.entradas * config.estimativa.reservaPorReferenciaUSD;
  if (comparaveis.length) {
    const imagens = comparaveis.reduce((t, r) => t + r.n, 0);
    const porImagem = comparaveis.reduce((t, r) => t + (r.custoCalculadoUSD ?? 0), 0) / imagens;
    return {
      valorUSD: porImagem * p.n + (p.entradas ? reservaEntradas : 0),
      base: `média de ${comparaveis.length} geração(ões) reais anteriores com o mesmo modelo, qualidade e tamanho`,
    };
  }
  return {
    valorUSD: config.estimativa.reservaPorImagemUSD[p.qualidade] * p.n + reservaEntradas,
    base: "reserva conservadora de config/geracao.json — a OpenAI não publica preço por imagem para este modelo",
  };
}

export interface ResumoConsumo {
  execucoesReais: number;
  simulacoes: number;
  falhas: number;
  imagensGeradas: number;
  custoCalculadoUSD: number;
  estimadoSemUsoUSD: number;
  totalContabilUSD: number;
}

export function resumir(registros: RegistroGeracao[]): ResumoConsumo {
  const reais = registros.filter((r) => r.modo === "real");
  return {
    execucoesReais: reais.length,
    simulacoes: registros.length - reais.length,
    falhas: reais.filter((r) => r.status === "falha").length,
    imagensGeradas: reais.reduce((t, r) => t + (r.status === "sucesso" ? r.saidas.length : 0), 0),
    custoCalculadoUSD: reais.reduce((t, r) => t + (r.custoCalculadoUSD ?? 0), 0),
    estimadoSemUsoUSD: reais.reduce((t, r) => t + (r.custoCalculadoUSD === null ? custoContabil(r) : 0), 0),
    totalContabilUSD: somar(registros),
  };
}
