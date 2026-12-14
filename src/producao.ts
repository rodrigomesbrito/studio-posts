import { promises as fs } from "node:fs";
import path from "node:path";
import { agoraIso, carimbo, escreverJson, existe, lerTexto, listarArquivos } from "./arquivos";
import { exibir, textoRef, type RefContainer, type RefPublicacao } from "./caminhos";
import { obterFormato, type Formato } from "./config";
import { ErroStudio } from "./erros";
import { dirPreviasPublicacao, salvarVersao } from "./estados";
import { hashDoLayout } from "./layout";
import { alterarManifesto, dirPublicacao, lerManifesto, obterPublicacao, registrarEvento, type Publicacao } from "./manifesto";
import { conteudoSecao, verificarPendencias } from "./pendencias";
import { comRenderizador, type Renderizador } from "./render";

export interface ResultadoPeca {
  ref: RefPublicacao;
  arquivos: string[];
  erros: string[];
  avisos: string[];
}

function nomeFinal(formato: Formato) {
  return (i: number, total: number) => (total === 1 ? `${formato.arquivo}.png` : `${formato.arquivo}-${String(i + 1).padStart(2, "0")}.png`);
}

const nomePrevia = (i: number) => `${String(i + 1).padStart(2, "0")}.png`;

function selecionar(publicacoes: Publicacao[], ids: string[] | undefined, filtro: (p: Publicacao) => boolean): Publicacao[] {
  if (!ids?.length) return publicacoes.filter(filtro);
  return ids.map((id) => {
    const pub = publicacoes.find((p) => p.id === id);
    if (!pub) throw new ErroStudio(`Publicação "${id}" não existe.`);
    return pub;
  });
}

/** Renderiza prévias (não consome API, não muda aprovações). planejada → em-producao na primeira prévia. */
export async function gerarPrevias(ref: RefContainer, ids?: string[], renderizador?: Renderizador): Promise<ResultadoPeca[]> {
  const executar = async (r: Renderizador) => {
    const manifesto = await lerManifesto(ref);
    const resultados: ResultadoPeca[] = [];
    for (const pub of selecionar(manifesto.publicacoes, ids, () => true)) {
      const dir = dirPublicacao(ref, pub);
      const refPub = { ...ref, publicacao: pub.id };
      const indice = path.join(dir, "layout", "index.html");
      if (!(await existe(indice))) {
        resultados.push({ ref: refPub, arquivos: [], erros: ["layout/index.html não existe"], avisos: [] });
        continue;
      }
      const formato = await obterFormato(pub.formato);
      const hash = await hashDoLayout(dir, pub);
      const destino = dirPreviasPublicacao(ref, pub.id);
      await fs.rm(destino, { recursive: true, force: true });
      const render = await r.renderizar({ arquivoHtml: indice, formato, destinoDir: destino, nomeArquivo: nomePrevia, capturarComErros: true, simularAutocolantes: true });
      await escreverJson(path.join(destino, "relatorio.json"), {
        publicacao: textoRef(refPub),
        geradaEm: agoraIso(),
        hashLayout: hash,
        formato: `${formato.largura}x${formato.altura}`,
        paginas: render.slides,
        erros: render.erros,
        avisos: render.avisos,
      });
      resultados.push({ ref: refPub, arquivos: render.arquivos, erros: render.erros, avisos: render.avisos });
      await alterarManifesto(ref, (m) => {
        const alvo = obterPublicacao(m, pub.id);
        alvo.revisao.ultimaPrevia = { em: agoraIso(), hash, erros: render.erros.length, avisos: render.avisos.length };
        if (alvo.estado === "planejada") registrarEvento(alvo, "em-producao", "primeira prévia gerada");
      });
    }
    return resultados;
  };
  return renderizador ? executar(renderizador) : comRenderizador(executar);
}

/**
 * Exporta peças aprovadas para final/. Confere pendências e se o layout é exatamente o aprovado;
 * a versão final anterior vai para versoes/ antes de ser substituída.
 */
export async function exportarPublicacoes(ref: RefContainer, ids?: string[]): Promise<{ resultados: ResultadoPeca[]; ignoradas: string[] }> {
  const manifesto = await lerManifesto(ref);
  const alvos = selecionar(manifesto.publicacoes, ids, (p) => p.estado === "aprovada");
  const ignoradas = ids?.length ? [] : manifesto.publicacoes.filter((p) => p.estado !== "aprovada").map((p) => `${p.id} (${p.estado})`);
  if (!alvos.length) return { resultados: [], ignoradas };

  const resultados = await comRenderizador(async (r) => {
    const lista: ResultadoPeca[] = [];
    for (const pub of alvos) {
      const refPub = { ...ref, publicacao: pub.id };
      const dir = dirPublicacao(ref, pub);
      const erros: string[] = [];

      if (pub.estado !== "aprovada" && pub.estado !== "exportada") {
        erros.push(`está "${pub.estado}" — só peças aprovadas são exportadas`);
      }
      const bloqueantes = (await verificarPendencias(ref, manifesto, pub)).filter((p) => p.bloqueante);
      erros.push(...bloqueantes.map((p) => `pendência: ${p.descricao}`));
      const hash = await hashDoLayout(dir, pub);
      if (pub.revisao.aprovada?.hash !== hash) {
        erros.push("o layout (ou algo que ele usa) mudou depois da aprovação — gere a prévia e aprove de novo");
      }
      if (erros.length) {
        lista.push({ ref: refPub, arquivos: [], erros, avisos: [] });
        continue;
      }

      const formato = await obterFormato(pub.formato);
      const temporario = path.join(dir, `.exportando-${carimbo()}`);
      const render = await r.renderizar({
        arquivoHtml: path.join(dir, "layout", "index.html"),
        formato,
        destinoDir: temporario,
        nomeArquivo: nomeFinal(formato),
        capturarComErros: false,
      });
      if (render.erros.length) {
        await fs.rm(temporario, { recursive: true, force: true });
        lista.push({ ref: refPub, arquivos: [], erros: render.erros, avisos: render.avisos });
        continue;
      }

      const final = path.join(dir, "final");
      if ((await listarArquivos(final)).length) {
        await salvarVersao(dir, "final-anterior", [{ origem: final, nome: "final" }]);
      }
      await fs.rm(final, { recursive: true, force: true });
      await fs.rename(temporario, final);
      const legenda = conteudoSecao(await lerTexto(path.join(dir, "briefing.md")), "Legenda") ?? "";
      await fs.writeFile(path.join(final, "legenda.md"), legenda + "\n");

      const arquivos = [...render.arquivos.map((a) => path.join(final, path.basename(a))), path.join(final, "legenda.md")];
      await alterarManifesto(ref, (m) => {
        const alvo = obterPublicacao(m, pub.id);
        alvo.revisao.exportada = { em: agoraIso(), hash, arquivos: arquivos.map((a) => path.relative(dir, a)) };
        if (alvo.estado !== "exportada") registrarEvento(alvo, "exportada");
      });
      lista.push({ ref: refPub, arquivos, erros: [], avisos: render.avisos });
    }
    return lista;
  });
  return { resultados, ignoradas };
}

export function resumoArquivos(arquivos: string[]): string[] {
  return arquivos.map((a) => exibir(a));
}
