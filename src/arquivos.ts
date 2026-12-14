import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { exibir } from "./caminhos";
import { ErroStudio } from "./erros";

export async function existe(caminho: string): Promise<boolean> {
  try {
    await fs.access(caminho);
    return true;
  } catch {
    return false;
  }
}

export async function lerTexto(caminho: string): Promise<string> {
  try {
    return await fs.readFile(caminho, "utf8");
  } catch {
    throw new ErroStudio(`Arquivo não encontrado: ${exibir(caminho)}`);
  }
}

export async function lerJson<T>(caminho: string, schema: z.ZodType<T>): Promise<T> {
  const texto = await lerTexto(caminho);
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch (erro) {
    throw new ErroStudio(`JSON inválido em ${exibir(caminho)}: ${(erro as Error).message}`);
  }
  const resultado = schema.safeParse(bruto);
  if (!resultado.success) {
    throw new ErroStudio(`Conteúdo inválido em ${exibir(caminho)}:\n${z.prettifyError(resultado.error)}`);
  }
  return resultado.data;
}

/** Escrita atômica: grava num arquivo temporário e renomeia. */
export async function escreverJson(caminho: string, dados: unknown): Promise<void> {
  await escreverTexto(caminho, JSON.stringify(dados, null, 2) + "\n");
}

export async function escreverTexto(caminho: string, texto: string): Promise<void> {
  await fs.mkdir(path.dirname(caminho), { recursive: true });
  const temporario = `${caminho}.${process.pid}.tmp`;
  await fs.writeFile(temporario, texto, "utf8");
  await fs.rename(temporario, caminho);
}

/** Cria o arquivo somente se ele ainda não existir. Retorna false quando já existia. */
export async function criarArquivoNovo(caminho: string, conteudo: string | Buffer): Promise<boolean> {
  await fs.mkdir(path.dirname(caminho), { recursive: true });
  try {
    await fs.writeFile(caminho, conteudo, { flag: "wx" });
    return true;
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw erro;
  }
}

export async function garantirDiretorio(caminho: string): Promise<void> {
  await fs.mkdir(caminho, { recursive: true });
}

export function sha256(conteudo: string | Buffer): string {
  return createHash("sha256").update(conteudo).digest("hex");
}

export async function sha256Arquivo(caminho: string): Promise<string> {
  return sha256(await fs.readFile(caminho));
}

/** Carimbo de data/hora local para nomes de arquivo: 20261103-104512. */
export function carimbo(data = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `${data.getFullYear()}${p(data.getMonth() + 1)}${p(data.getDate())}-` +
    `${p(data.getHours())}${p(data.getMinutes())}${p(data.getSeconds())}`
  );
}

export function agoraIso(): string {
  return new Date().toISOString();
}

/** Lista arquivos (não pastas) de forma recursiva. Retorna caminhos absolutos ordenados. */
export async function listarArquivos(dir: string): Promise<string[]> {
  if (!(await existe(dir))) return [];
  const entradas = await fs.readdir(dir, { recursive: true, withFileTypes: true });
  return entradas
    .filter((e) => e.isFile() && e.name !== ".DS_Store")
    .map((e) => path.join(e.parentPath, e.name))
    .sort();
}

export async function listarPastas(dir: string): Promise<string[]> {
  if (!(await existe(dir))) return [];
  const entradas = await fs.readdir(dir, { withFileTypes: true });
  return entradas.filter((e) => e.isDirectory()).map((e) => e.name).sort();
}

/** Escolhe um nome que ainda não existe acrescentando -2, -3… antes da extensão. */
export async function caminhoLivre(caminho: string): Promise<string> {
  if (!(await existe(caminho))) return caminho;
  const ext = path.extname(caminho);
  const base = caminho.slice(0, caminho.length - ext.length);
  for (let i = 2; ; i++) {
    const candidato = `${base}-${i}${ext}`;
    if (!(await existe(candidato))) return candidato;
  }
}
