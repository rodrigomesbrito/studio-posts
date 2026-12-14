import path from "node:path";
import { chromium, type Browser, type BrowserContext } from "playwright";
import sharp from "sharp";
import { garantirDiretorio } from "./arquivos";
import { urlLocal } from "./caminhos";
import { configExportacao, type Formato } from "./config";
import { ErroStudio } from "./erros";
import { iniciarServidor, type ServidorLocal } from "./servidor";

export interface Diagnostico {
  slides: number;
  erros: string[];
  avisos: string[];
}

export interface ResultadoRender extends Diagnostico {
  arquivos: string[];
}

export interface PedidoRender {
  arquivoHtml: string;
  formato: Formato;
  destinoDir: string;
  /** Nome do arquivo da página i (0-based) de um total. */
  nomeArquivo: (indice: number, total: number) => string;
  /** Prévia: captura mesmo com erros para que eles possam ser vistos. Exportação: nunca. */
  capturarComErros: boolean;
  /**
   * Prévia: mostra a simulação dos autocolantes do Instagram (sondagem, perguntas, link…) para revisão.
   * Marca <html data-simulacao="autocolantes">; o CSS só desenha a simulação com esse atributo (ou no navegador).
   * Exportação: nunca — o autocolante é colocado no Instagram e não faz parte da arte.
   */
  simularAutocolantes?: boolean;
}

const CSS_CAPTURA = `
*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
`;

/** Chromium + servidor local reutilizados durante um lote de renderizações. */
export class Renderizador {
  private constructor(
    private readonly navegador: Browser,
    private readonly contexto: BrowserContext,
    private readonly servidor: ServidorLocal,
    private readonly timeoutMs: number,
  ) {}

  static async abrir(): Promise<Renderizador> {
    const { render } = await configExportacao();
    const servidor = await iniciarServidor();
    try {
      const navegador = await chromium.launch();
      const contexto = await navegador.newContext({ deviceScaleFactor: 1, reducedMotion: "reduce", colorScheme: "light" });
      return new Renderizador(navegador, contexto, servidor, render.timeoutMs);
    } catch (erro) {
      await servidor.fechar();
      throw new ErroStudio(
        `Não consegui abrir o Chromium do Playwright: ${(erro as Error).message.split("\n")[0]}`,
        "Rode: npx playwright install chromium",
      );
    }
  }

  get urlBase(): string {
    return this.servidor.url;
  }

  async renderizar(pedido: PedidoRender): Promise<ResultadoRender> {
    const { formato } = pedido;
    const pagina = await this.contexto.newPage();
    await pagina.setViewportSize({ width: formato.largura, height: formato.altura });
    const erros: string[] = [];
    const avisos: string[] = [];
    pagina.on("response", (r) => {
      if (r.status() >= 400 && !r.url().endsWith("/favicon.ico")) erros.push(`recurso não carregou (${r.status()}): ${new URL(r.url()).pathname}`);
    });
    pagina.on("requestfailed", (r) => erros.push(`recurso falhou: ${new URL(r.url()).pathname} (${r.failure()?.errorText ?? "?"})`));
    pagina.on("pageerror", (e) => erros.push(`erro de script: ${e.message}`));
    pagina.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("favicon")) avisos.push(`console: ${m.text()}`);
    });

    try {
      // O transpilador (tsx/esbuild) pode envolver funções em __name(); a função vai serializada para o navegador.
      await pagina.addInitScript({ content: "globalThis.__name = globalThis.__name || ((f) => f);" });
      await pagina.goto(this.servidor.url + urlLocal(pedido.arquivoHtml), { waitUntil: "networkidle", timeout: this.timeoutMs });
      await pagina.addStyleTag({ content: CSS_CAPTURA });
      if (pedido.simularAutocolantes) {
        await pagina.evaluate(() => document.documentElement.setAttribute("data-simulacao", "autocolantes"));
      }
      const diag = await pagina.evaluate(diagnosticarNoNavegador, {
        formato: formato.id,
        largura: formato.largura,
        altura: formato.altura,
        seguro: formato.areaSegura ?? null,
      });
      erros.push(...diag.erros);
      avisos.push(...diag.avisos);

      if (diag.slides < formato.paginas.minimo || diag.slides > formato.paginas.maximo) {
        erros.push(
          `${formato.nome} precisa de ${formato.paginas.minimo}–${formato.paginas.maximo} página(s) <section class="slide">; encontrei ${diag.slides}.`,
        );
      }

      const arquivos: string[] = [];
      if (diag.slides > 0 && (erros.length === 0 || pedido.capturarComErros)) {
        await garantirDiretorio(pedido.destinoDir);
        const slides = await pagina.locator(".slide").all();
        for (const [i, slide] of slides.entries()) {
          const destino = path.join(pedido.destinoDir, pedido.nomeArquivo(i, slides.length));
          await slide.screenshot({ path: destino, type: "png", animations: "disabled", caret: "hide", scale: "css", timeout: this.timeoutMs });
          const meta = await sharp(destino).metadata();
          if (meta.width !== formato.largura || meta.height !== formato.altura) {
            erros.push(`${path.basename(destino)} saiu com ${meta.width}×${meta.height}; esperado ${formato.largura}×${formato.altura}.`);
          }
          arquivos.push(destino);
        }
      }
      return { slides: diag.slides, erros, avisos, arquivos };
    } catch (erro) {
      erros.push(`falha ao renderizar: ${(erro as Error).message.split("\n")[0]}`);
      return { slides: 0, erros, avisos, arquivos: [] };
    } finally {
      await pagina.close();
    }
  }

  /** Captura uma página inteira (usado para a imagem do painel). */
  async capturarPaginaInteira(caminhoUrl: string, destino: string, largura: number): Promise<void> {
    const pagina = await this.contexto.newPage();
    await pagina.setViewportSize({ width: largura, height: 900 });
    try {
      await pagina.goto(this.servidor.url + caminhoUrl, { waitUntil: "networkidle", timeout: this.timeoutMs });
      await pagina.evaluate(() => document.fonts.ready.then(() => undefined));
      // O painel usa loading="lazy": sem isto, as miniaturas abaixo da primeira tela saem em branco na captura.
      await pagina.evaluate(async () => {
        const imagens = [...document.images];
        for (const img of imagens) img.loading = "eager";
        await Promise.all(imagens.map((img) => img.decode().catch(() => null)));
      });
      await garantirDiretorio(path.dirname(destino));
      await pagina.screenshot({ path: destino, fullPage: true, type: "jpeg", quality: 82, animations: "disabled" });
    } finally {
      await pagina.close();
    }
  }

  async fechar(): Promise<void> {
    await this.contexto.close();
    await this.navegador.close();
    await this.servidor.fechar();
  }
}

/** Executa uma tarefa com um renderizador aberto e garante o fechamento. */
export async function comRenderizador<T>(tarefa: (r: Renderizador) => Promise<T>): Promise<T> {
  const r = await Renderizador.abrir();
  try {
    return await tarefa(r);
  } finally {
    await r.fechar();
  }
}

/**
 * Roda dentro do Chromium (é serializada pelo Playwright: não pode usar nada de fora).
 * Espera fontes e imagens e procura problemas técnicos de composição.
 */
async function diagnosticarNoNavegador(p: {
  formato: string;
  largura: number;
  altura: number;
  seguro: { topo: number; base: number; laterais: number } | null;
}): Promise<Diagnostico> {
  const erros: string[] = [];
  const avisos: string[] = [];
  const trecho = (t: string) => {
    const s = t.replace(/\s+/g, " ").trim();
    return s.length > 40 ? s.slice(0, 40) + "…" : s;
  };

  document.documentElement.setAttribute("data-modo", "render");
  await Promise.all([...document.fonts].map((f) => f.load().catch(() => null)));
  await document.fonts.ready;
  await Promise.all([...document.images].map((img) => img.decode().catch(() => null)));
  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));

  if (document.body.dataset.formato !== p.formato) {
    erros.push(`<body data-formato="${document.body.dataset.formato ?? ""}"> não corresponde ao formato da publicação (${p.formato}).`);
  }
  for (const f of document.fonts) {
    if (f.status === "error") erros.push(`fonte não carregou: ${f.family} (${f.style}, ${f.weight})`);
  }
  for (const img of document.images) {
    if (!img.complete || img.naturalWidth === 0) erros.push(`imagem não carregou: ${img.getAttribute("src")}`);
  }

  const declaradas = new Set([...document.fonts].map((f) => f.family.replace(/["']/g, "").trim()));
  const genericas = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[a-z-]+|emoji|math|inherit|initial)$/i;
  const fontesSemArquivo = new Set<string>();

  const slides = [...document.querySelectorAll<HTMLElement>(".slide")];
  slides.forEach((slide, i) => {
    const n = i + 1;
    const r = slide.getBoundingClientRect();
    if (Math.round(r.width) !== p.largura || Math.round(r.height) !== p.altura) {
      erros.push(`página ${n}: ${Math.round(r.width)}×${Math.round(r.height)} px, esperado ${p.largura}×${p.altura}.`);
    }
    const seguro = p.seguro
      ? { esq: r.left + p.seguro.laterais, dir: r.right - p.seguro.laterais, topo: r.top + p.seguro.topo, base: r.bottom - p.seguro.base }
      : null;

    const percorrer = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    const foraDaArte = new Set<string>();
    const foraDoSeguro = new Set<string>();
    for (let no = percorrer.nextNode(); no; no = percorrer.nextNode()) {
      const texto = no.textContent ?? "";
      const pai = no.parentElement;
      if (!texto.trim() || !pai) continue;
      const estilo = getComputedStyle(pai);
      if (estilo.visibility === "hidden" || Number(estilo.opacity) === 0) continue;
      const primeira = estilo.fontFamily.split(",")[0]!.replace(/["']/g, "").trim();
      if (primeira && !genericas.test(primeira) && !declaradas.has(primeira)) fontesSemArquivo.add(primeira);

      const intervalo = document.createRange();
      intervalo.selectNodeContents(no);
      for (const q of intervalo.getClientRects()) {
        if (q.width < 1 || q.height < 1) continue;
        const fora = q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1;
        if (fora && !pai.closest("[data-sangria]")) foraDaArte.add(trecho(texto));
        if (seguro && !fora && !pai.closest("[data-livre-area-segura]")) {
          if (q.left < seguro.esq - 1 || q.right > seguro.dir + 1 || q.top < seguro.topo - 1 || q.bottom > seguro.base + 1) {
            foraDoSeguro.add(trecho(texto));
          }
        }
      }
    }
    for (const t of foraDaArte) avisos.push(`página ${n}: texto ultrapassa a arte — "${t}" (marque data-sangria se for intencional)`);
    for (const t of foraDoSeguro) avisos.push(`página ${n}: texto fora da área segura do Story — "${t}"`);

    for (const el of slide.querySelectorAll<HTMLElement>("*")) {
      const estilo = getComputedStyle(el);
      const recorta = /hidden|clip/.test(estilo.overflow + estilo.overflowX + estilo.overflowY);
      if (recorta && el.textContent?.trim() && !el.closest("[data-sangria]")) {
        if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) {
          avisos.push(`página ${n}: conteúdo cortado em <${el.tagName.toLowerCase()}${el.className ? "." + String(el.className).split(" ")[0] : ""}> — "${trecho(el.textContent)}"`);
        }
      }
      if (el instanceof HTMLImageElement && el.naturalWidth > 0) {
        const q = el.getBoundingClientRect();
        const ajuste = estilo.objectFit;
        const ex = q.width / el.naturalWidth;
        const ey = q.height / el.naturalHeight;
        const escala = ajuste === "cover" ? Math.max(ex, ey) : ajuste === "contain" || ajuste === "scale-down" ? Math.min(ex, ey) : ajuste === "none" ? 1 : Math.max(ex, ey);
        if (escala > 1.15) {
          avisos.push(`página ${n}: imagem ampliada ${Math.round(escala * 100)}% (pode perder nitidez) — ${el.getAttribute("src")}`);
        }
      }
    }
  });
  for (const f of fontesSemArquivo) avisos.push(`fonte "${f}" não tem arquivo local declarado (@font-face) — o resultado depende do sistema`);

  return { slides: slides.length, erros, avisos };
}
