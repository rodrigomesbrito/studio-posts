import path from "node:path";
import { existe, lerTexto, sha256, sha256Arquivo } from "./arquivos";
import { DIR_TEMPLATES, raizConteudo, RAIZ_PROJETO } from "./caminhos";
import { obterFormato } from "./config";
import type { Publicacao } from "./manifesto";

export interface DependenciasLayout {
  /** Arquivos locais referenciados (absolutos), incluindo os de folhas de estilo encadeadas. */
  locais: string[];
  ausentes: { referencia: string; em: string }[];
  externas: string[];
}

const RE_ATRIBUTO = /\b(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi;
const RE_SRCSET = /\bsrcset\s*=\s*["']([^"']+)["']/gi;
const RE_URL_CSS = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;
const RE_IMPORT_CSS = /@import\s+["']([^"']+)["']/gi;

function semComentarios(texto: string, tipo: "html" | "css"): string {
  return tipo === "html" ? texto.replace(/<!--[\s\S]*?-->/g, "") : texto.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** Resolve uma referência como o servidor local faria: /templates → projeto, /… → conteúdo, resto → relativo. */
export function resolverReferencia(referencia: string, arquivoOrigem: string): string | "externa" | "virtual" {
  const limpa = referencia.trim().split(/[?#]/)[0]!;
  if (!limpa || /^(https?:|data:|blob:|mailto:|about:)/i.test(referencia)) return "externa";
  if (limpa.startsWith("/_studio/")) return "virtual";
  const decodificada = decodeURIComponent(limpa);
  if (decodificada.startsWith("/templates/")) return path.join(RAIZ_PROJETO, decodificada);
  if (decodificada.startsWith("/")) return path.join(raizConteudo(), decodificada);
  return path.resolve(path.dirname(arquivoOrigem), decodificada);
}

export async function dependenciasDoLayout(indexHtml: string): Promise<DependenciasLayout> {
  const resultado: DependenciasLayout = { locais: [], ausentes: [], externas: [] };
  const visitados = new Set<string>();

  async function visitar(arquivo: string, tipo: "html" | "css"): Promise<void> {
    if (visitados.has(arquivo)) return;
    visitados.add(arquivo);
    const texto = semComentarios(await lerTexto(arquivo), tipo);
    const refs: string[] = [];
    for (const m of texto.matchAll(RE_URL_CSS)) refs.push(m[2]!);
    if (tipo === "html") {
      for (const m of texto.matchAll(RE_ATRIBUTO)) refs.push(m[1]!);
      for (const m of texto.matchAll(RE_SRCSET)) refs.push(...m[1]!.split(",").map((s) => s.trim().split(/\s+/)[0]!));
    } else {
      for (const m of texto.matchAll(RE_IMPORT_CSS)) refs.push(m[1]!);
    }
    for (const ref of refs) {
      if (ref.startsWith("#")) continue;
      const alvo = resolverReferencia(ref, arquivo);
      if (alvo === "virtual") continue;
      if (alvo === "externa") {
        if (!/^data:/i.test(ref)) resultado.externas.push(ref);
        continue;
      }
      if (!(await existe(alvo))) {
        resultado.ausentes.push({ referencia: ref, em: arquivo });
        continue;
      }
      if (!resultado.locais.includes(alvo)) resultado.locais.push(alvo);
      if (alvo.endsWith(".css")) await visitar(alvo, "css");
    }
  }

  await visitar(indexHtml, "html");
  resultado.locais.sort();
  return resultado;
}

/**
 * Impressão digital do que a peça renderiza: HTML, CSS, imagens, fontes e o formato configurado.
 * Muda quando qualquer coisa visível muda — é o que liga a prévia aprovada ao arquivo exportado.
 */
export async function hashDoLayout(dirPublicacao: string, pub: Publicacao): Promise<string> {
  const indice = path.join(dirPublicacao, "layout", "index.html");
  const deps = await dependenciasDoLayout(indice);
  const partes: string[] = [`formato:${JSON.stringify(await obterFormato(pub.formato))}`];
  for (const arquivo of [indice, ...deps.locais]) {
    const rotulo = arquivo.startsWith(DIR_TEMPLATES) ? path.relative(RAIZ_PROJETO, arquivo) : path.relative(raizConteudo(), arquivo);
    partes.push(`${rotulo}:${await sha256Arquivo(arquivo)}`);
  }
  for (const a of deps.ausentes) partes.push(`ausente:${a.referencia}`);
  return sha256(partes.join("\n"));
}

/** Contagem estática de páginas (<section class="slide">) — o renderizador confere de novo no navegador. */
export function contarSlides(html: string): number {
  return [...semComentarios(html, "html").matchAll(/<section\b[^>]*\bclass\s*=\s*["'][^"']*\bslide\b[^"']*["']/gi)].length;
}
