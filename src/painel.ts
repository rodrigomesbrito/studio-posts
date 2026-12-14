import path from "node:path";
import { escreverTexto, existe, lerJson, lerTexto, listarArquivos } from "./arquivos";
import { dirContainer, raizConteudo, textoRef, urlLocal, type RefContainer } from "./caminhos";
import { obterFormato } from "./config";
import { dirPreviasPublicacao } from "./estados";
import { lerRegistros, resumir, todosOsContainers } from "./imagens/registro";
import { hashDoLayout } from "./layout";
import { dirPublicacao, lerManifesto, ROTULO_ESTADO, type Estado, type Manifesto, type Publicacao } from "./manifesto";
import { verificarPendencias } from "./pendencias";
import type { Renderizador } from "./render";
import { z } from "zod";

const ESCALA = 0.25;

const Relatorio = z.object({ geradaEm: z.string(), erros: z.array(z.string()), avisos: z.array(z.string()) });

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rel = (de: string, para: string) => path.relative(de, para).split(path.sep).map(encodeURIComponent).join("/");
const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-PT", { dateStyle: "short", timeStyle: "short" });

const CSS = `
:root {
  --mesa: #a4a4a1; --tinta: #121212; --tinta-2: #3a3a38; --linha: #8c8c89; --papel: #ececea;
  --planejada: #6e6e6b; --em-producao: #1f4fd1; --aguardando-aprovacao: #b86e00; --aprovada: #1d7a3d; --exportada: #0e4d26; --bloqueada: #b3261e;
  --sans: ui-sans-serif, -apple-system, "Helvetica Neue", Arial, sans-serif; --mono: ui-monospace, "SF Mono", Menlo, monospace;
}
* { box-sizing: border-box; margin: 0; }
body { background: var(--mesa); color: var(--tinta); font: 14px/1.45 var(--sans); padding: 40px 48px 80px; }
a { color: inherit; }
header { display: grid; grid-template-columns: 1fr auto; gap: 8px 32px; align-items: end; border-bottom: 2px solid var(--tinta); padding-bottom: 16px; margin-bottom: 8px; }
h1 { font-size: 30px; line-height: 1.1; letter-spacing: -0.01em; }
.sub { font: 12px var(--mono); color: var(--tinta-2); }
.contagem { display: flex; gap: 18px; flex-wrap: wrap; justify-content: end; font: 12px var(--mono); }
.contagem b { font-size: 18px; font-family: var(--sans); display: block; }
.nota { font: 12px var(--mono); color: var(--tinta-2); margin: 10px 0 0; }
h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; margin: 40px 0 14px; padding-top: 8px; border-top: 1px solid var(--linha); }
.pecas { display: flex; flex-wrap: wrap; gap: 36px 40px; align-items: flex-start; }
.peca { display: grid; gap: 8px; max-width: 100%; }
.tiras { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; }
.tiras img, .vazio { display: block; box-shadow: 0 1px 2px rgb(0 0 0 / 0.25), 0 6px 18px rgb(0 0 0 / 0.12); background: var(--papel); }
.vazio { display: grid; place-items: center; font: 12px var(--mono); color: var(--tinta-2); text-align: center; padding: 16px; }
.rotulo { display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; }
.rotulo strong { font-size: 14px; }
.meta { font: 11.5px var(--mono); color: var(--tinta-2); }
.estado { font: 600 11px var(--mono); color: #fff; padding: 2px 7px 3px; border-radius: 2px; background: var(--cor); white-space: nowrap; }
.alerta { font: 11.5px var(--mono); color: var(--bloqueada); }
.imagem { font: 11.5px var(--mono); max-width: 560px; padding-left: 8px; border-left: 3px solid var(--cor, var(--planejada)); }
.imagem--sem { --cor: var(--bloqueada); color: var(--bloqueada); }
.imagem--por-montar, .imagem--parcial { --cor: var(--aguardando-aprovacao); }
.imagem--simulacao { --cor: var(--em-producao); }
.imagem--rascunho { --cor: var(--aguardando-aprovacao); }
.imagem--aprovada { --cor: var(--aprovada); }
details { font: 11.5px var(--mono); color: var(--tinta-2); max-width: 560px; }
details li { margin-left: 16px; }
.campanhas { display: grid; gap: 28px; }
.campanha { display: grid; grid-template-columns: 300px 1fr; gap: 24px; align-items: start; border-top: 1px solid var(--linha); padding-top: 18px; }
`;

function badge(estado: Estado): string {
  return `<span class="estado" style="--cor: var(--${estado})">${esc(ROTULO_ESTADO[estado])}</span>`;
}

function contagens(manifesto: Manifesto): string {
  const total = (e: Estado) => manifesto.publicacoes.filter((p) => p.estado === e).length;
  const itens = (Object.keys(ROTULO_ESTADO) as Estado[])
    .filter((e) => total(e) > 0)
    .map((e) => `<span><b>${total(e)}</b>${esc(ROTULO_ESTADO[e])}</span>`);
  return `<div class="contagem"><span><b>${manifesto.publicacoes.length}</b>publicações</span>${itens.join("")}</div>`;
}

function pagina(titulo: string, corpo: string): string {
  return `<!doctype html>
<html lang="pt">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(titulo)}</title><style>${CSS}</style></head>
<body>
${corpo}
</body>
</html>
`;
}

type SituacaoImagem = "sem" | "por-montar" | "parcial" | "simulacao" | "rascunho" | "aprovada";
const ROTULO_IMAGEM: Record<SituacaoImagem, string> = {
  sem: "sem imagem",
  "por-montar": "imagem planeada · ainda não está no layout",
  parcial: "imagem planeada · só parte está no layout",
  simulacao: "imagem planeada · marcador de simulação",
  rascunho: "imagem gerada · ainda não aprovada",
  aprovada: "imagem aprovada",
};

/** Imagens planeadas (briefing › "Imagens necessárias", specs entre crases) e o que o layout usa hoje. */
async function imagensPlaneadas(dirPub: string): Promise<{ situacao: SituacaoImagem; specs: string[] }> {
  const briefing = path.join(dirPub, "briefing.md");
  const texto = (await existe(briefing)) ? await lerTexto(briefing) : "";
  const secao = texto.match(/^## Imagens necessárias\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/m)?.[1] ?? "";
  const specs = [...new Set([...secao.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]!).filter((s) => !s.endsWith(".md")))];
  if (!specs.length) return { situacao: "sem", specs };
  const indice = path.join(dirPub, "layout", "index.html");
  const html = (await existe(indice)) ? (await lerTexto(indice)).replace(/<!--[\s\S]*?-->/g, "") : "";
  const usadas = [...html.matchAll(/src="([^"]+\.(?:png|jpe?g|webp))"/g)].map((m) => m[1]!).filter((s) => !s.includes("/logos/"));
  const situacao: SituacaoImagem = !usadas.length
    ? "por-montar"
    : new Set(usadas).size < specs.length
      ? "parcial"
      : usadas.some((s) => s.endsWith(".simulacao.png"))
      ? "simulacao"
      : usadas.every((s) => s.includes("/aprovados/"))
        ? "aprovada"
        : "rascunho";
  return { situacao, specs };
}

/** Imagens de uma publicação para o painel: prévias se houver, senão o final exportado. */
async function imagensDaPublicacao(ref: RefContainer, idPub: string, dirPub: string): Promise<{ arquivos: string[]; origem: "previa" | "final" | null }> {
  const previas = (await listarArquivos(dirPreviasPublicacao(ref, idPub))).filter((a) => a.endsWith(".png"));
  if (previas.length) return { arquivos: previas, origem: "previa" };
  const finais = (await listarArquivos(path.join(dirPub, "final"))).filter((a) => a.endsWith(".png"));
  return finais.length ? { arquivos: finais, origem: "final" } : { arquivos: [], origem: null };
}

export async function gerarPainelContainer(ref: RefContainer): Promise<string> {
  const manifesto = await lerManifesto(ref);
  const dirPainel = path.join(dirContainer(ref), "previews");
  const destino = path.join(dirPainel, "painel.html");
  const consumo = resumir(await lerRegistros(ref));

  const grupos = new Map<string, string[]>();
  const ordemFases = [...manifesto.fases, "sem fase"];
  // Ordem de publicação: data (sem data no fim); no mesmo dia, o post do feed antes dos Stories.
  const ordemPublicacao = (a: Publicacao, b: Publicacao) =>
    (a.data ?? "9999").localeCompare(b.data ?? "9999") ||
    Number(a.formato === "story") - Number(b.formato === "story") ||
    a.id.localeCompare(b.id);
  for (const pub of [...manifesto.publicacoes].sort(ordemPublicacao)) {
    const formato = await obterFormato(pub.formato);
    const dirPub = dirPublicacao(ref, pub);
    const { arquivos, origem } = await imagensDaPublicacao(ref, pub.id, dirPub);
    const largura = Math.round(formato.largura * ESCALA);
    const altura = Math.round(formato.altura * ESCALA);
    const tiras = arquivos.length
      ? arquivos
          .map((a) => `<a href="${rel(dirPainel, a)}"><img src="${rel(dirPainel, a)}" width="${largura}" height="${altura}" alt="${esc(pub.id)} — ${esc(path.basename(a))}" loading="lazy"></a>`)
          .join("")
      : `<div class="vazio" style="width:${largura}px;height:${altura}px">sem prévia<br>npm run previa</div>`;

    const relatorioArq = path.join(dirPreviasPublicacao(ref, pub.id), "relatorio.json");
    const relatorio = origem === "previa" && (await existe(relatorioArq)) ? await lerJson(relatorioArq, Relatorio).catch(() => null) : null;
    const desatualizada =
      origem === "previa" && pub.revisao.ultimaPrevia && (await existe(path.join(dirPub, "layout", "index.html")))
        ? pub.revisao.ultimaPrevia.hash !== (await hashDoLayout(dirPub, pub))
        : false;
    const bloqueantes = (await verificarPendencias(ref, manifesto, pub)).filter((p) => p.bloqueante);
    const problemas = [...(relatorio?.erros ?? []).map((e) => `erro: ${e}`), ...(relatorio?.avisos ?? [])];

    const imagem = await imagensPlaneadas(dirPub);
    const linhas = [
      `<div class="rotulo"><strong>${esc(pub.id)}</strong>${badge(pub.estado)}</div>`,
      `<div class="meta">${esc(formato.nome)} · ${arquivos.length || "–"} pág. · ${esc(pub.familia)}${pub.data ? ` · ${esc(pub.data)}` : ""}${origem === "final" ? " · final exportado" : ""}${relatorio ? ` · prévia ${esc(dataHora(relatorio.geradaEm))}` : ""}</div>`,
      `<div class="imagem imagem--${imagem.situacao}">${esc(ROTULO_IMAGEM[imagem.situacao])}${imagem.specs.length ? `: ${esc(imagem.specs.join(", "))}` : ""}</div>`,
      desatualizada ? `<div class="alerta">prévia desatualizada — o layout mudou</div>` : "",
      pub.bloqueio ? `<div class="alerta">bloqueada: ${esc(pub.bloqueio.motivo)}</div>` : "",
      bloqueantes.length ? `<div class="alerta">${bloqueantes.length} pendência(s): ${esc(bloqueantes.map((p) => p.descricao).join("; "))}</div>` : "",
      problemas.length
        ? `<details${relatorio?.erros.length ? " open" : ""}><summary>${relatorio?.erros.length ?? 0} erro(s), ${relatorio?.avisos.length ?? 0} aviso(s)</summary><ul>${problemas.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></details>`
        : "",
    ];
    const cartao = `<article class="peca" id="${esc(pub.id)}"><div class="tiras">${tiras}</div>${linhas.filter(Boolean).join("\n")}</article>`;
    const fase = pub.fase && ordemFases.includes(pub.fase) ? pub.fase : "sem fase";
    grupos.set(fase, [...(grupos.get(fase) ?? []), cartao]);
  }

  const secoes = ordemFases
    .filter((f) => grupos.has(f))
    .map((f) => `<h2>${esc(f)}</h2>\n<section class="pecas">${grupos.get(f)!.join("\n")}</section>`)
    .join("\n");
  const corpo = `<header>
<div><div class="sub">${esc(manifesto.marca)} · ${esc(manifesto.tipo === "avulsos" ? "posts avulsos" : "campanha")}</div><h1>${esc(manifesto.nome)}</h1>
<div class="sub">Painel gerado em ${esc(dataHora(new Date().toISOString()))} · miniaturas a ${ESCALA * 100}% (≈ tamanho na grade do feed) · clique para ver em tamanho real</div></div>
${contagens(manifesto)}
</header>
<p class="nota">Consumo OpenAI registrado localmente: US$ ${consumo.totalContabilUSD.toFixed(2)} de US$ ${manifesto.orcamento.limiteUSD.toFixed(2)} · ${consumo.imagensGeradas} imagem(ns) real(is), ${consumo.simulacoes} simulação(ões). Valores calculados localmente — a cobrança oficial está em platform.openai.com/usage.</p>
${secoes || `<p class="nota">Nenhuma publicação ainda. Crie com npm run peca:criar -- ${esc(textoRef(ref))} --slug … --formato … --familia …</p>`}`;
  await escreverTexto(destino, pagina(`${manifesto.nome} — painel`, corpo));
  return destino;
}

export async function gerarPainelGeral(): Promise<string> {
  const destino = path.join(raizConteudo(), "painel.html");
  const blocos: string[] = [];
  for (const ref of await todosOsContainers()) {
    const manifesto = await lerManifesto(ref);
    const painel = path.join(dirContainer(ref), "previews", "painel.html");
    const miniaturas: string[] = [];
    for (const pub of manifesto.publicacoes.slice(0, 12)) {
      const { arquivos } = await imagensDaPublicacao(ref, pub.id, dirPublicacao(ref, pub));
      const formato = await obterFormato(pub.formato);
      if (arquivos[0]) {
        miniaturas.push(`<img src="${rel(raizConteudo(), arquivos[0])}" width="${Math.round(formato.largura * 0.14)}" height="${Math.round(formato.altura * 0.14)}" alt="${esc(pub.id)}" loading="lazy">`);
      }
    }
    blocos.push(`<article class="campanha">
<div><div class="sub">${esc(ref.marca)}</div><h2 style="border:0;margin:4px 0 8px;padding:0;text-transform:none;letter-spacing:0;font-size:20px">${(await existe(painel)) ? `<a href="${rel(raizConteudo(), painel)}">${esc(manifesto.nome)}</a>` : esc(manifesto.nome)}</h2>${contagens(manifesto).replace('class="contagem"', 'class="contagem" style="justify-content:start"')}</div>
<div class="tiras">${miniaturas.join("") || `<span class="meta">sem prévias</span>`}</div>
</article>`);
  }
  const corpo = `<header><div><div class="sub">Studio Posts</div><h1>Todas as marcas e campanhas</h1><div class="sub">Gerado em ${esc(dataHora(new Date().toISOString()))}</div></div></header>
<section class="campanhas">${blocos.join("\n") || `<p class="nota">Nenhuma marca ainda. Crie com npm run marca:criar.</p>`}</section>`;
  await escreverTexto(destino, pagina("Studio Posts — painel geral", corpo));
  return destino;
}

/** Gera o painel do container (e o geral). Com um renderizador, salva também previews/painel.jpg para revisão rápida. */
export async function gerarPaineis(ref: RefContainer | null, renderizador?: Renderizador): Promise<{ arquivos: string[]; imagem: string | null }> {
  const arquivos: string[] = [];
  const containers = ref ? [ref] : await todosOsContainers();
  for (const c of containers) arquivos.push(await gerarPainelContainer(c));
  arquivos.push(await gerarPainelGeral());
  let imagem: string | null = null;
  if (renderizador && ref) {
    imagem = path.join(dirContainer(ref), "previews", "painel.jpg");
    await renderizador.capturarPaginaInteira(urlLocal(arquivos[0]!), imagem, 1720);
  }
  return { arquivos, imagem };
}
