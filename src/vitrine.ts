import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { z } from "zod";
import { escreverTexto, existe, garantirDiretorio, lerJson, lerTexto, listarArquivos } from "./arquivos";
import { RAIZ_PROJETO, dirContainer, dirMarca, type RefContainer } from "./caminhos";
import { obterFormato } from "./config";
import { ErroStudio } from "./erros";
import { dirPreviasPublicacao } from "./estados";
import { dirPublicacao, lerManifesto, type Publicacao } from "./manifesto";

/**
 * Vitrine: site estático (HTML/CSS/JS, sem dependências) para o cliente ver a campanha em mockups do Instagram,
 * por ordem de publicação. Lê o manifesto, os briefings (hora e legenda) e as prévias; pronto para a Vercel.
 * Opcional: `vitrine.json` na pasta da campanha (perfil, títulos por publicação, aviso).
 */

const Config = z.object({
  perfil: z.object({ nome: z.string(), utilizador: z.string() }).partial().default({}),
  titulos: z.record(z.string(), z.string()).default({}),
  aviso: z.string().optional(),
});

const LOCALE = "pt-PT";
const DIR_MODELO = path.join(RAIZ_PROJETO, "src", "modelo-vitrine");

function secao(texto: string, titulo: string): string {
  const re = new RegExp(`^## ${titulo}\\s*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m");
  return (texto.match(re)?.[1] ?? "").replace(/<!--[\s\S]*?-->/g, "").trim();
}

function dataLocal(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

export interface ResultadoVitrine {
  destino: string;
  publicacoes: number;
  imagens: number;
  semPrevia: string[];
}

export async function gerarVitrine(ref: RefContainer, destino?: string): Promise<ResultadoVitrine> {
  const manifesto = await lerManifesto(ref);
  const dirCampanha = dirContainer(ref);
  const arqConfig = path.join(dirCampanha, "vitrine.json");
  const config = (await existe(arqConfig)) ? await lerJson(arqConfig, Config) : Config.parse({});
  const saidaDir = destino ? path.resolve(destino) : path.join(RAIZ_PROJETO, "vitrine", `${ref.marca}-${ref.container}`);
  const dirImg = path.join(saidaDir, "img");
  await fs.rm(dirImg, { recursive: true, force: true });
  await garantirDiretorio(dirImg);

  // Avatar: logótipo negativo da marca.
  const logos = (await listarArquivos(path.join(dirMarca(ref.marca), "assets", "logos"))).filter((a) => /negativo.*\.png$/i.test(a));
  if (logos[0]) await sharp(logos[0]).resize(256, 256, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(path.join(dirImg, "avatar.png"));

  const ordem = (a: Publicacao, b: Publicacao) =>
    (a.data ?? "9999").localeCompare(b.data ?? "9999") || Number(a.formato === "story") - Number(b.formato === "story") || a.id.localeCompare(b.id);

  const dias = new Map<string, unknown[]>();
  const semPrevia: string[] = [];
  let imagens = 0;
  for (const pub of [...manifesto.publicacoes].sort(ordem)) {
    if (!pub.data) continue;
    const pngs = (await listarArquivos(dirPreviasPublicacao(ref, pub.id))).filter((a) => a.endsWith(".png")).sort();
    if (!pngs.length) {
      semPrevia.push(pub.id);
      continue;
    }
    const formato = await obterFormato(pub.formato);
    const paginas: string[] = [];
    for (const [i, png] of pngs.entries()) {
      const nome = `${pub.id}-${String(i + 1).padStart(2, "0")}.jpg`;
      await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(dirImg, nome));
      paginas.push(`img/${nome}`);
      imagens++;
    }
    const briefingArq = path.join(dirPublicacao(ref, pub), "briefing.md");
    const briefing = (await existe(briefingArq)) ? await lerTexto(briefingArq) : "";
    const hora = briefing.match(/Data prevista: \d{4}-\d{2}-\d{2}, (\d{1,2}h\d{2})/)?.[1] ?? null;
    const textoLegenda = secao(briefing, "Legenda");
    const legenda = /^não se aplica/i.test(textoLegenda) || textoLegenda.includes("[PENDENTE")
      ? []
      : textoLegenda.split(/\n\s*\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
    const quando = dataLocal(pub.data).toLocaleDateString(LOCALE, { day: "numeric", month: "long" }) + (hora ? ` · ${hora}` : "");
    const lista = dias.get(pub.data) ?? [];
    lista.push({
      id: pub.id,
      titulo: config.titulos[pub.id] ?? pub.id,
      formato: pub.formato === "carrossel" ? "carrossel" : pub.formato === "story" ? "story" : "feed",
      hora,
      quando,
      largura: formato.largura,
      altura: formato.altura,
      paginas,
      legenda,
    });
    dias.set(pub.data, lista);
  }

  const datas = [...dias.keys()];
  if (!datas.length) throw new ErroStudio("Nenhuma publicação com data e prévia.", "Rode npm run previa antes da vitrine.");
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => dataLocal(iso).toLocaleDateString(LOCALE, o);
  const primeiro = datas[0]!;
  const ultimo = datas[datas.length - 1]!;
  const periodo = `${fmt(primeiro, { day: "numeric" })} a ${fmt(ultimo, { day: "numeric", month: "long", year: "numeric" })}`;

  const dados = {
    campanha: { nome: manifesto.nome, periodo },
    perfil: { nome: config.perfil.nome ?? manifesto.marca, utilizador: config.perfil.utilizador ?? manifesto.marca },
    aviso: config.aviso ?? null,
    dias: datas.map((d) => ({
      data: d,
      titulo: fmt(d, { day: "numeric", month: "long", year: "numeric" }),
      semana: fmt(d, { weekday: "long" }),
      semanaCurta: fmt(d, { weekday: "short" }).replace(".", ""),
      dia: fmt(d, { day: "numeric" }),
      mesCurto: fmt(d, { month: "short" }).replace(".", ""),
      pubs: dias.get(d),
    })),
  };

  const modelo = await lerTexto(path.join(DIR_MODELO, "index.html"));
  await escreverTexto(path.join(saidaDir, "index.html"), modelo.replace("{{titulo}}", `${manifesto.nome} · ${dados.perfil.nome}`));
  for (const arq of ["vitrine.css", "vitrine.js"]) await fs.copyFile(path.join(DIR_MODELO, arq), path.join(saidaDir, arq));
  await escreverTexto(path.join(saidaDir, "dados.js"), `window.VITRINE = ${JSON.stringify(dados, null, 2)};\n`);
  await escreverTexto(
    path.join(saidaDir, "vercel.json"),
    JSON.stringify({ cleanUrls: true, headers: [{ source: "/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }] }, null, 2) + "\n",
  );
  return { destino: saidaDir, publicacoes: [...dias.values()].flat().length, imagens, semPrevia };
}
