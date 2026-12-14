import path from "node:path";
import { fileURLToPath } from "node:url";
import { ErroStudio } from "./erros";

/** Pasta do código, templates e configurações. */
export const RAIZ_PROJETO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DIR_TEMPLATES = path.join(RAIZ_PROJETO, "templates");
export const DIR_CONFIG = path.join(RAIZ_PROJETO, "config");

/** Pasta que contém `marcas/`. Igual à raiz do projeto, exceto nos testes (STUDIO_CONTEUDO). */
export function raizConteudo(): string {
  const alternativa = process.env.STUDIO_CONTEUDO;
  return alternativa ? path.resolve(alternativa) : RAIZ_PROJETO;
}

export function dirMarcas(): string {
  return path.join(raizConteudo(), "marcas");
}

/** Identificador reservado para os posts avulsos de uma marca (sem campanha). */
export const ID_AVULSOS = "avulsos";

const RE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validarId(id: string, rotulo: string): string {
  if (!RE_ID.test(id)) {
    throw new ErroStudio(
      `${rotulo} inválido: "${id}".`,
      "Use apenas letras minúsculas sem acento, números e hífens (ex.: black-friday-2026).",
    );
  }
  return id;
}

/** Converte texto livre em identificador: "Black Friday 2026" → "black-friday-2026". */
export function paraId(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface RefContainer {
  marca: string;
  /** Id da campanha ou "avulsos". */
  container: string;
}

export interface RefPublicacao extends RefContainer {
  publicacao: string;
}

/** Interpreta "marca", "marca/campanha" ou "marca/campanha/publicacao". */
export function lerRef(texto: string): { marca: string; container?: string; publicacao?: string } {
  const partes = texto.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
  if (partes.length < 1 || partes.length > 3) {
    throw new ErroStudio(
      `Referência inválida: "${texto}".`,
      "Formato esperado: marca, marca/campanha ou marca/campanha/publicacao (use 'avulsos' no lugar da campanha para posts avulsos).",
    );
  }
  const [marca, container, publicacao] = partes as [string, string?, string?];
  validarId(marca, "Id de marca");
  if (container) validarId(container, "Id de campanha");
  if (publicacao) validarId(publicacao, "Id de publicação");
  return { marca, container, publicacao };
}

export function exigirContainer(texto: string): RefContainer {
  const ref = lerRef(texto);
  if (!ref.container) {
    throw new ErroStudio(`Informe a campanha: "${texto}/<campanha>" ou "${texto}/${ID_AVULSOS}".`);
  }
  return { marca: ref.marca, container: ref.container };
}

export function exigirPublicacao(texto: string): RefPublicacao {
  const ref = lerRef(texto);
  if (!ref.container || !ref.publicacao) {
    throw new ErroStudio(`Informe a publicação completa: marca/campanha/publicacao (recebido "${texto}").`);
  }
  return { marca: ref.marca, container: ref.container, publicacao: ref.publicacao };
}

export function textoRef(ref: RefContainer | RefPublicacao): string {
  return "publicacao" in ref ? `${ref.marca}/${ref.container}/${ref.publicacao}` : `${ref.marca}/${ref.container}`;
}

export function dirMarca(marca: string): string {
  return path.join(dirMarcas(), marca);
}

export function dirContainer(ref: RefContainer): string {
  return ref.container === ID_AVULSOS
    ? path.join(dirMarca(ref.marca), "posts-avulsos")
    : path.join(dirMarca(ref.marca), "campanhas", ref.container);
}

/** Resolve um caminho relativo garantindo que ele não escapa da pasta base. */
export function resolverDentro(base: string, relativo: string): string {
  const absoluto = path.resolve(base, relativo);
  const rel = path.relative(base, absoluto);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new ErroStudio(`Caminho fora da pasta permitida: "${relativo}".`);
  }
  return absoluto;
}

/** URL servida pelo servidor local para um arquivo de conteúdo ou template. */
export function urlLocal(absoluto: string): string {
  const base = absoluto.startsWith(DIR_TEMPLATES + path.sep) ? RAIZ_PROJETO : raizConteudo();
  return "/" + path.relative(base, absoluto).split(path.sep).map(encodeURIComponent).join("/");
}

/** Caminho curto para mensagens: relativo à raiz de conteúdo quando possível. */
export function exibir(absoluto: string): string {
  const rel = path.relative(raizConteudo(), absoluto);
  return rel.startsWith("..") ? absoluto : rel;
}

/**
 * Descobre a marca/container de um arquivo dentro de marcas/ (ex.: um spec de prompt).
 * Retorna também a publicação quando o arquivo está dentro de pecas/<pasta>/<id>/.
 */
export function localizarArquivo(absoluto: string): { ref: RefContainer; publicacao: string | null } {
  const rel = path.relative(dirMarcas(), path.resolve(absoluto));
  const partes = rel.split(path.sep);
  if (rel.startsWith("..") || partes.length < 3) {
    throw new ErroStudio(`O arquivo não está dentro de uma campanha ou dos posts avulsos: ${absoluto}`);
  }
  const marca = partes[0]!;
  let container: string;
  let resto: string[];
  if (partes[1] === "campanhas" && partes.length >= 4) {
    container = partes[2]!;
    resto = partes.slice(3);
  } else if (partes[1] === "posts-avulsos") {
    container = ID_AVULSOS;
    resto = partes.slice(2);
  } else {
    throw new ErroStudio(`O arquivo não está dentro de uma campanha ou dos posts avulsos: ${absoluto}`);
  }
  const publicacao = resto[0] === "pecas" && resto.length >= 4 ? resto[2]! : null;
  return { ref: { marca, container }, publicacao };
}
