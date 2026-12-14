import { constants, promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { agoraIso, existe, garantirDiretorio, sha256Arquivo } from "../arquivos";
import { dirContainer, exibir, localizarArquivo, validarId, type RefContainer } from "../caminhos";
import { ErroStudio } from "../erros";
import { alterarManifesto, lerManifesto, TIPOS_ASSET, type Asset } from "../manifesto";
import { lerRegistros } from "./registro";

export interface OpcoesAprovacao {
  arquivo: string;
  nome: string;
  tipo?: Asset["tipo"];
  /** Obrigatória para imagens que não vieram do registro de gerações (ex.: foto original da marca). */
  origem?: string;
  publicavel?: boolean;
  notas?: string;
}

/**
 * Copia uma imagem escolhida para assets/aprovados/ e registra no manifesto.
 * Nunca sobrescreve: um nome já usado exige outro nome (ex.: hero-teaser-v2).
 */
export async function aprovarImagem(opcoes: OpcoesAprovacao): Promise<{ ref: RefContainer; asset: Asset; destino: string }> {
  const origemAbs = path.resolve(opcoes.arquivo);
  if (!(await existe(origemAbs))) throw new ErroStudio(`Arquivo não encontrado: ${opcoes.arquivo}`);
  const { ref } = localizarArquivo(origemAbs);
  const id = validarId(opcoes.nome, "Nome do asset");
  if (opcoes.tipo && !TIPOS_ASSET.includes(opcoes.tipo)) {
    throw new ErroStudio(`Tipo inválido: ${opcoes.tipo}.`, `Tipos: ${TIPOS_ASSET.join(", ")}.`);
  }
  await sharp(origemAbs).metadata().catch(() => {
    throw new ErroStudio(`${opcoes.arquivo} não é uma imagem legível.`);
  });

  const dir = dirContainer(ref);
  const relativo = path.relative(dir, origemAbs).split(path.sep).join("/");
  const registro = (await lerRegistros(ref)).find((r) => r.saidas.includes(relativo));
  if (registro?.modo === "simulacao" || relativo.includes(".simulacao.")) {
    throw new ErroStudio("Imagens de simulação não podem ser aprovadas — são marcadores sem conteúdo real.");
  }
  if (!registro && !opcoes.origem) {
    throw new ErroStudio(
      "Esta imagem não veio do registro de gerações; informe de onde ela vem.",
      'Ex.: --origem "foto original enviada pela marca em 2026-11-03, uso autorizado"',
    );
  }
  const deReferencias = relativo.split("/").includes("referencias");
  const publicavel = opcoes.publicavel ?? !deReferencias;

  const manifesto = await lerManifesto(ref);
  if (manifesto.assets.some((a) => a.id === id)) {
    throw new ErroStudio(`Já existe um asset aprovado chamado "${id}".`, `Use outro nome (ex.: ${id}-v2). O aprovado anterior é preservado.`);
  }
  const destino = path.join(dir, "assets", "aprovados", `${id}${path.extname(origemAbs).toLowerCase()}`);
  await garantirDiretorio(path.dirname(destino));
  try {
    await fs.copyFile(origemAbs, destino, constants.COPYFILE_EXCL);
  } catch {
    throw new ErroStudio(`${exibir(destino)} já existe e não será sobrescrito.`, `Use outro nome (ex.: ${id}-v2).`);
  }

  const asset: Asset = {
    id,
    arquivo: path.relative(dir, destino).split(path.sep).join("/"),
    tipo: opcoes.tipo ?? (registro ? "imagem-gerada" : "original"),
    origem: registro ? `OpenAI ${registro.modelo} · ${registro.qualidade} · geração ${registro.id} (${relativo})` : opcoes.origem!,
    geracaoId: registro?.id ?? null,
    publicavel,
    aprovadoEm: agoraIso(),
    sha256: await sha256Arquivo(destino),
    ...(opcoes.notas ? { notas: opcoes.notas } : {}),
  };
  await alterarManifesto(ref, (m) => {
    m.assets.push(asset);
  });
  return { ref, asset, destino };
}
