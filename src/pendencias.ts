import path from "node:path";
import { existe, lerTexto } from "./arquivos";
import { dirContainer, type RefContainer } from "./caminhos";
import { dirPublicacao, type Manifesto, type Publicacao } from "./manifesto";

export interface Dado {
  chave: string;
  informacao: string;
  valor: string;
  estado: "verificado" | "pendente";
  fonte: string;
}

export interface Pendencia {
  tipo: "dado" | "texto" | "dependencia";
  /** Bloqueante = impede aguardando-aprovação, aprovação e exportação. */
  bloqueante: boolean;
  descricao: string;
}

const normalizar = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

/** Lê a primeira tabela Markdown com colunas Chave e Estado. */
export function lerTabelaDados(markdown: string): Dado[] {
  const linhas = markdown.split("\n").map((l) => l.trim());
  const celulas = (l: string) => l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const inicio = linhas.findIndex((l) => {
    if (!l.startsWith("|")) return false;
    const cab = celulas(l).map(normalizar);
    return cab.includes("chave") && cab.includes("estado");
  });
  if (inicio < 0) return [];
  const cab = celulas(linhas[inicio]!).map(normalizar);
  const col = (nome: string) => cab.indexOf(nome);
  const dados: Dado[] = [];
  for (const linha of linhas.slice(inicio + 2)) {
    if (!linha.startsWith("|")) break;
    const c = celulas(linha);
    const chave = c[col("chave")] ?? "";
    if (!chave) continue;
    dados.push({
      chave,
      informacao: c[col("informacao")] ?? "",
      valor: c[col("valor")] ?? "",
      estado: normalizar(c[col("estado")] ?? "") === "verificado" ? "verificado" : "pendente",
      fonte: c[col("fonte")] ?? "",
    });
  }
  return dados;
}

export async function lerDadosAprovados(ref: RefContainer): Promise<Dado[]> {
  const arquivo = path.join(dirContainer(ref), "dados-aprovados.md");
  return (await existe(arquivo)) ? lerTabelaDados(await lerTexto(arquivo)) : [];
}

/** Seções do briefing cujo conteúdo vai para a peça publicada. */
export const SECOES_PUBLICADAS = ["texto da arte", "legenda", "cta"];

const RE_PENDENTE = /\[PENDENTE[^\]]*\]/gi;

/** Divide um Markdown em seções de nível 2 (## Título). */
export function secoes(markdown: string): Map<string, string> {
  const mapa = new Map<string, string>();
  const partes = markdown.split(/^## +/m).slice(1);
  for (const parte of partes) {
    const quebra = parte.indexOf("\n");
    const titulo = normalizar(quebra < 0 ? parte : parte.slice(0, quebra));
    mapa.set(titulo, quebra < 0 ? "" : parte.slice(quebra + 1));
  }
  return mapa;
}

/** Texto da seção sem comentários HTML. */
export function conteudoSecao(markdown: string, titulo: string): string | null {
  const s = secoes(markdown).get(normalizar(titulo));
  return s === undefined ? null : s.replace(/<!--[\s\S]*?-->/g, "").trim();
}

export async function verificarPendencias(ref: RefContainer, manifesto: Manifesto, pub: Publicacao): Promise<Pendencia[]> {
  const pendencias: Pendencia[] = [];
  const dir = dirPublicacao(ref, pub);

  const dados = await lerDadosAprovados(ref);
  for (const chave of pub.dependencias.dados) {
    const dado = dados.find((d) => d.chave === chave);
    if (!dado) {
      pendencias.push({ tipo: "dado", bloqueante: true, descricao: `dado "${chave}" não existe em dados-aprovados.md` });
    } else if (dado.estado !== "verificado") {
      pendencias.push({ tipo: "dado", bloqueante: true, descricao: `dado "${chave}" (${dado.informacao || "sem descrição"}) está pendente` });
    }
  }

  const briefing = path.join(dir, "briefing.md");
  if (await existe(briefing)) {
    for (const [titulo, texto] of secoes(await lerTexto(briefing))) {
      const marcas = texto.replace(/<!--[\s\S]*?-->/g, "").match(RE_PENDENTE);
      if (!marcas) continue;
      const bloqueante = SECOES_PUBLICADAS.includes(titulo);
      pendencias.push({
        tipo: "texto",
        bloqueante,
        descricao: `briefing › ${titulo}: ${marcas.length} marcador(es) ${marcas[0]}${bloqueante ? "" : " (não bloqueia)"}`,
      });
    }
  } else {
    pendencias.push({ tipo: "texto", bloqueante: true, descricao: "briefing.md não existe" });
  }

  const layout = path.join(dir, "layout", "index.html");
  if (await existe(layout)) {
    const marcas = (await lerTexto(layout)).replace(/<!--[\s\S]*?-->/g, "").match(RE_PENDENTE);
    if (marcas) {
      pendencias.push({ tipo: "texto", bloqueante: true, descricao: `layout: ${marcas.length} texto(s) provisório(s), ex.: ${marcas[0]}` });
    }
  }

  for (const idDep of pub.dependencias.publicacoes) {
    const dep = manifesto.publicacoes.find((p) => p.id === idDep);
    if (!dep) {
      pendencias.push({ tipo: "dependencia", bloqueante: true, descricao: `depende de "${idDep}", que não existe` });
    } else if (dep.estado !== "aprovada" && dep.estado !== "exportada") {
      pendencias.push({ tipo: "dependencia", bloqueante: true, descricao: `depende de "${idDep}", ainda ${dep.estado}` });
    }
  }
  return pendencias;
}
