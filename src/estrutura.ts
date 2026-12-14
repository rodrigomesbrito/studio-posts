import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  agoraIso,
  caminhoLivre,
  criarArquivoNovo,
  existe,
  garantirDiretorio,
  lerJson,
  lerTexto,
  sha256Arquivo,
} from "./arquivos";
import {
  DIR_TEMPLATES,
  dirContainer,
  dirMarca,
  exibir,
  ID_AVULSOS,
  textoRef,
  urlLocal,
  validarId,
  type RefContainer,
  type RefPublicacao,
} from "./caminhos";
import { configExportacao, configGeracao, obterFormato, type Formato } from "./config";
import {
  briefingMd,
  campanhaCss,
  campanhaMd,
  dadosAprovadosMd,
  identidadeMd,
  marcaCss,
  paginaLayout,
  planoEditorialMd,
} from "./documentos";
import { ErroStudio } from "./erros";
import {
  alterarManifesto,
  caminhoManifesto,
  dirPublicacao,
  lerManifesto,
  Manifesto,
  obterPublicacao,
  type Publicacao,
} from "./manifesto";

export const MarcaJson = z.object({
  versao: z.literal(1),
  id: z.string(),
  nome: z.string().min(1),
  idioma: z.string().min(2),
  criadaEm: z.string(),
});
export type MarcaJson = z.infer<typeof MarcaJson>;

/** Resultado de um comando de criação: o que foi criado e o que já existia (e foi mantido). */
export interface Relatorio {
  criados: string[];
  mantidos: string[];
}

async function arquivo(rel: Relatorio, caminho: string, conteudo: string | Buffer): Promise<void> {
  (await criarArquivoNovo(caminho, conteudo) ? rel.criados : rel.mantidos).push(caminho);
}

async function pasta(rel: Relatorio, caminho: string): Promise<void> {
  if (await existe(caminho)) return;
  await garantirDiretorio(caminho);
  rel.criados.push(caminho + path.sep);
}

export async function lerMarca(marca: string): Promise<MarcaJson> {
  const arquivoMarca = path.join(dirMarca(marca), "marca.json");
  if (!(await existe(arquivoMarca))) {
    throw new ErroStudio(`A marca "${marca}" não existe.`, `Crie com: npm run marca:criar -- ${marca} --nome "Nome da marca"`);
  }
  return lerJson(arquivoMarca, MarcaJson);
}

function manifestoNovo(tipo: "campanha" | "avulsos", marca: string, id: string, nome: string, limiteUSD: number, fases: string[]): Manifesto {
  return Manifesto.parse({
    versao: 1,
    tipo,
    marca,
    id,
    nome,
    criadoEm: agoraIso(),
    documentos:
      tipo === "campanha"
        ? { campanha: "campanha.md", planoEditorial: "plano-editorial.md", dadosAprovados: "dados-aprovados.md" }
        : { dadosAprovados: "dados-aprovados.md" },
    orcamento: { limiteUSD },
    fases,
  });
}

/** Cria a estrutura da marca. Se já existir, mantém tudo e cria só o que faltar. */
export async function criarMarca(opcoes: { id: string; nome?: string; idioma?: string }): Promise<Relatorio> {
  const id = validarId(opcoes.id, "Id de marca");
  const dir = dirMarca(id);
  const rel: Relatorio = { criados: [], mantidos: [] };
  const existente = (await existe(path.join(dir, "marca.json"))) ? await lerMarca(id) : null;
  const nome = existente?.nome ?? opcoes.nome;
  const idioma = existente?.idioma ?? opcoes.idioma ?? "pt-PT";
  if (!nome) throw new ErroStudio("Informe o nome da marca.", `Ex.: npm run marca:criar -- ${id} --nome "Nome da marca"`);

  const marcaJson: MarcaJson = { versao: 1, id, nome, idioma, criadaEm: agoraIso() };
  await arquivo(rel, path.join(dir, "marca.json"), JSON.stringify(marcaJson, null, 2) + "\n");
  await arquivo(rel, path.join(dir, "identidade.md"), identidadeMd(nome, idioma));
  await arquivo(rel, path.join(dir, "marca.css"), marcaCss(nome));
  for (const sub of ["assets/logos", "assets/fontes", "assets/fotos", "referencias", "campanhas"]) {
    await pasta(rel, path.join(dir, sub));
  }

  const { limites } = await configGeracao();
  const avulsos = path.join(dir, "posts-avulsos");
  await arquivo(
    rel,
    path.join(avulsos, "manifesto.json"),
    JSON.stringify(manifestoNovo("avulsos", id, ID_AVULSOS, `Posts avulsos — ${nome}`, limites.orcamentoPadraoCampanhaUSD, []), null, 2) + "\n",
  );
  await arquivo(rel, path.join(avulsos, "dados-aprovados.md"), dadosAprovadosMd(`Posts avulsos — ${nome}`));
  await criarPastasDeProducao(rel, avulsos);
  return rel;
}

async function criarPastasDeProducao(rel: Relatorio, dir: string): Promise<void> {
  for (const sub of ["referencias", "assets/prompts", "assets/rascunhos", "assets/aprovados", "pecas", "logs"]) {
    await pasta(rel, path.join(dir, sub));
  }
}

/** Cria a campanha. Com `plano`, preserva o arquivo original em plano-original/ e registra a origem. */
export async function criarCampanha(opcoes: {
  ref: RefContainer;
  nome?: string;
  orcamentoUSD?: number;
  fases?: string[];
  plano?: string;
}): Promise<Relatorio & { planoOriginal?: string }> {
  const { ref } = opcoes;
  if (ref.container === ID_AVULSOS) throw new ErroStudio(`"${ID_AVULSOS}" é reservado para posts avulsos e já vem com a marca.`);
  await lerMarca(ref.marca);
  const dir = dirContainer(ref);
  const rel: Relatorio & { planoOriginal?: string } = { criados: [], mantidos: [] };
  const jaExiste = await existe(caminhoManifesto(ref));
  const nome = jaExiste ? (await lerManifesto(ref)).nome : (opcoes.nome ?? ref.container);
  const fases = opcoes.fases ?? [];

  let origem: string | null = null;
  if (opcoes.plano) {
    const fonte = path.resolve(opcoes.plano);
    if (!(await existe(fonte))) throw new ErroStudio(`Planejamento não encontrado: ${opcoes.plano}`);
    const destino = await caminhoLivre(path.join(dir, "plano-original", path.basename(fonte)));
    await garantirDiretorio(path.dirname(destino));
    await fs.copyFile(fonte, destino);
    const hash = await sha256Arquivo(destino);
    origem = `\`plano-original/${path.basename(destino)}\` — importado em ${agoraIso().slice(0, 10)} de \`${fonte}\` (sha256 ${hash.slice(0, 12)})`;
    rel.criados.push(destino);
    rel.planoOriginal = destino;
  }

  const { limites } = await configGeracao();
  const manifesto = manifestoNovo("campanha", ref.marca, ref.container, nome, opcoes.orcamentoUSD ?? limites.orcamentoPadraoCampanhaUSD, fases);
  await arquivo(rel, caminhoManifesto(ref), JSON.stringify(manifesto, null, 2) + "\n");
  await arquivo(rel, path.join(dir, "campanha.md"), campanhaMd(nome, fases));
  await arquivo(rel, path.join(dir, "campanha.css"), campanhaCss(nome));
  await arquivo(rel, path.join(dir, "plano-editorial.md"), planoEditorialMd(nome, origem));
  await arquivo(rel, path.join(dir, "dados-aprovados.md"), dadosAprovadosMd(nome));
  await criarPastasDeProducao(rel, dir);

  if (origem && rel.mantidos.includes(path.join(dir, "plano-editorial.md"))) {
    // Campanha já existia: registra a nova origem sem reescrever o plano de trabalho.
    const plano = path.join(dir, "plano-editorial.md");
    await fs.appendFile(plano, `\n> Novo planejamento recebido: ${origem}\n`);
  }
  return rel;
}

/** Blocos <!-- slide:papel --> … <!-- /slide --> de um template. */
export async function lerBlocosTemplate(familia: string): Promise<Map<string, string>> {
  const arquivoSlides = path.join(DIR_TEMPLATES, familia, "slides.html");
  if (!(await existe(arquivoSlides))) {
    const familias = (await fs.readdir(DIR_TEMPLATES, { withFileTypes: true }))
      .filter((e) => e.isDirectory() && e.name !== "base")
      .map((e) => e.name);
    throw new ErroStudio(`Família de template desconhecida: "${familia}".`, `Disponíveis: ${familias.join(", ")}.`);
  }
  const html = await lerTexto(arquivoSlides);
  const blocos = new Map<string, string>();
  for (const m of html.matchAll(/<!--\s*slide:([a-z-]+)\s*-->([\s\S]*?)<!--\s*\/slide\s*-->/g)) {
    blocos.set(m[1]!, m[2]!.trim());
  }
  if (!blocos.has("unico")) throw new ErroStudio(`O template ${familia}/slides.html precisa de um bloco <!-- slide:unico -->.`);
  return blocos;
}

/** Monta N páginas: 1 → unico; N → capa + conteudo × (N−2) + fecho (usa unico quando o papel não existe). */
export function comporSlides(blocos: Map<string, string>, total: number): string {
  const unico = blocos.get("unico")!;
  const papel = (i: number) =>
    total === 1 ? unico : i === 0 ? (blocos.get("capa") ?? unico) : i === total - 1 ? (blocos.get("fecho") ?? unico) : (blocos.get("conteudo") ?? unico);
  return Array.from({ length: total }, (_, i) =>
    papel(i)
      .replaceAll("{{n}}", String(i + 1))
      .replaceAll("{{total}}", String(total)),
  ).join("\n\n");
}

async function folhasDeEstilo(ref: RefContainer): Promise<string[]> {
  const folhas = ["/_studio/formatos.css", "/templates/base/base.css", urlLocal(path.join(dirMarca(ref.marca), "marca.css"))];
  if (ref.container !== ID_AVULSOS) folhas.push(urlLocal(path.join(dirContainer(ref), "campanha.css")));
  folhas.push("style.css");
  return folhas;
}

function proximoId(manifesto: Manifesto, formato: Formato, prefixos: Map<string, string>, slug: string): string {
  const prefixo = formato.prefixoId;
  let maior = 0;
  for (const pub of manifesto.publicacoes) {
    if ((prefixos.get(pub.formato) ?? "") !== prefixo) continue;
    const m = pub.id.match(new RegExp(`^${prefixo}(\\d+)-`));
    if (m) maior = Math.max(maior, Number(m[1]));
  }
  return `${prefixo}${String(maior + 1).padStart(2, "0")}-${slug}`;
}

export interface OpcoesPublicacao {
  ref: RefContainer;
  slug: string;
  formato: string;
  familia?: string;
  paginas?: number;
  fase?: string | null;
  data?: string | null;
  dados?: string[];
  /** Duplica o layout de uma publicação existente (ex.: transformar post em Story). */
  base?: RefPublicacao;
}

export async function criarPublicacao(opcoes: OpcoesPublicacao): Promise<Relatorio & { ref: RefPublicacao; pub: Publicacao }> {
  const { ref } = opcoes;
  const slug = validarId(opcoes.slug, "Slug da publicação");
  const formato = await obterFormato(opcoes.formato);
  const marca = await lerMarca(ref.marca);
  const manifesto = await lerManifesto(ref);

  if (opcoes.data && !/^\d{4}-\d{2}-\d{2}$/.test(opcoes.data)) throw new ErroStudio(`Data inválida: ${opcoes.data}. Use AAAA-MM-DD.`);
  if (opcoes.fase && manifesto.fases.length && !manifesto.fases.includes(opcoes.fase)) {
    throw new ErroStudio(`Fase "${opcoes.fase}" não existe na campanha.`, `Fases: ${manifesto.fases.join(", ")}.`);
  }

  let basePub: { ref: RefPublicacao; pub: Publicacao; dir: string } | null = null;
  if (opcoes.base) {
    const m = await lerManifesto(opcoes.base);
    const pub = obterPublicacao(m, opcoes.base.publicacao);
    basePub = { ref: opcoes.base, pub, dir: dirPublicacao(opcoes.base, pub) };
  }

  const familia = opcoes.familia ?? basePub?.pub.familia;
  if (!familia) throw new ErroStudio("Informe a família do layout (--familia teaser|institucional|informativo|promocional).");
  // Valida o template antes de gravar qualquer arquivo (falha não deixa pasta pela metade).
  const blocos = basePub ? null : await lerBlocosTemplate(familia);
  const paginas = opcoes.paginas ?? (formato.paginas.minimo > 1 ? (formato.paginasPadrao ?? formato.paginas.minimo) : 1);
  if (paginas < formato.paginas.minimo || paginas > formato.paginas.maximo) {
    throw new ErroStudio(`${formato.nome} aceita de ${formato.paginas.minimo} a ${formato.paginas.maximo} páginas (pedido: ${paginas}).`);
  }

  const { formatos } = await configExportacao();
  const prefixos = new Map(Object.entries(formatos).map(([id, f]) => [id, f.prefixoId]));
  const id = proximoId(manifesto, formato, prefixos, slug);
  const caminho = path.posix.join("pecas", formato.pasta, id);
  const dir = path.join(dirContainer(ref), caminho);
  if (await existe(dir)) throw new ErroStudio(`A pasta ${exibir(dir)} já existe e não será sobrescrita.`);

  const refPub: RefPublicacao = { ...ref, publicacao: id };
  const rel: Relatorio = { criados: [], mantidos: [] };
  const dados = opcoes.dados ?? [];

  // Briefing
  let briefing = briefingMd({
    ref: textoRef(refPub),
    id,
    formatoNome: formato.nome,
    largura: formato.largura,
    altura: formato.altura,
    paginas,
    multiplasPaginas: formato.paginas.maximo > 1,
    ehStory: formato.id === "story",
    familia,
    fase: opcoes.fase ?? null,
    data: opcoes.data ?? null,
    dados,
    ...(basePub ? { baseadaEm: textoRef(basePub.ref) } : {}),
  });
  if (basePub && (await existe(path.join(basePub.dir, "briefing.md")))) {
    // Mantém a copy aprovada da peça de origem: reaproveita do "## Objetivo" em diante.
    const original = await lerTexto(path.join(basePub.dir, "briefing.md"));
    const corpo = original.indexOf("## Objetivo");
    if (corpo >= 0) briefing = briefing.slice(0, briefing.indexOf("## Objetivo")) + original.slice(corpo);
  }
  await arquivo(rel, path.join(dir, "briefing.md"), briefing);

  // Layout
  const folhas = await folhasDeEstilo(ref);
  const titulo = `${id} · ${manifesto.nome}`;
  if (basePub) {
    const origemLayout = path.join(basePub.dir, "layout");
    await fs.cp(origemLayout, path.join(dir, "layout"), { recursive: true, errorOnExist: true, force: false });
    const indice = path.join(dir, "layout", "index.html");
    const html = (await lerTexto(indice))
      .replace(/data-formato="[^"]*"/, `data-formato="${formato.id}"`)
      .replace(/<title>[^<]*<\/title>/, `<title>${titulo}</title>`);
    await fs.writeFile(indice, html);
    rel.criados.push(path.join(dir, "layout") + path.sep);
  } else {
    const html = paginaLayout({ idioma: marca.idioma, titulo, formato: formato.id, familia, folhas, slides: comporSlides(blocos!, paginas) });
    await arquivo(rel, path.join(dir, "layout", "index.html"), html);
    const css = await lerTexto(path.join(DIR_TEMPLATES, familia, "style.css"));
    await arquivo(rel, path.join(dir, "layout", "style.css"), css);
  }
  for (const sub of ["prompts", "imagens"]) await pasta(rel, path.join(dir, sub));

  const pub: Publicacao = {
    id,
    formato: formato.id,
    familia,
    caminho,
    fase: opcoes.fase ?? null,
    data: opcoes.data ?? null,
    estado: "planejada",
    dependencias: { dados, publicacoes: basePub && basePub.ref.container === ref.container ? [basePub.pub.id] : [] },
    revisao: { ultimaPrevia: null, submetida: null, aprovada: null, exportada: null },
    bloqueio: null,
    historico: [{ em: agoraIso(), de: null, para: "planejada", ...(basePub ? { motivo: `baseada em ${textoRef(basePub.ref)}` } : {}) }],
  };
  await alterarManifesto(ref, (m) => {
    m.publicacoes.push(pub);
  });
  return { ...rel, ref: refPub, pub };
}
