import { promises as fs } from "node:fs";
import path from "node:path";
import { agoraIso, caminhoLivre, carimbo, existe, garantirDiretorio } from "./arquivos";
import { dirContainer, exibir, textoRef, type RefContainer, type RefPublicacao } from "./caminhos";
import { ErroStudio } from "./erros";
import { hashDoLayout } from "./layout";
import {
  alterarManifesto,
  dirPublicacao,
  obterPublicacao,
  registrarEvento,
  ROTULO_ESTADO,
  type Estado,
  type Publicacao,
} from "./manifesto";
import { verificarPendencias, type Pendencia } from "./pendencias";

/** Transições permitidas por comando. "exportada" só é alcançada por npm run exportar. */
export const TRANSICOES: Record<Estado, Estado[]> = {
  planejada: ["em-producao", "bloqueada"],
  "em-producao": ["aguardando-aprovacao", "planejada", "bloqueada"],
  "aguardando-aprovacao": ["aprovada", "em-producao", "bloqueada"],
  aprovada: ["em-producao", "bloqueada"],
  exportada: ["em-producao", "bloqueada"],
  bloqueada: ["planejada", "em-producao"],
};

export function dirPreviasPublicacao(ref: RefContainer, idPublicacao: string): string {
  return path.join(dirContainer(ref), "previews", idPublicacao);
}

/** Copia arquivos/pastas para <publicação>/versoes/<carimbo>-<rotulo>/ e devolve o destino. */
export async function salvarVersao(dirPub: string, rotulo: string, itens: { origem: string; nome: string }[]): Promise<string | null> {
  const presentes = [];
  for (const item of itens) if (await existe(item.origem)) presentes.push(item);
  if (!presentes.length) return null;
  const destino = await caminhoLivre(path.join(dirPub, "versoes", `${carimbo()}-${rotulo}`));
  await garantirDiretorio(destino);
  for (const item of presentes) {
    await fs.cp(item.origem, path.join(destino, item.nome), { recursive: true, errorOnExist: true, force: false });
  }
  return destino;
}

function listar(pendencias: Pendencia[]): string {
  return pendencias.map((p) => `  • ${p.descricao}`).join("\n");
}

export interface ResultadoEstado {
  pub: Publicacao;
  pendencias: Pendencia[];
  versao: string | null;
}

export async function mudarEstado(ref: RefPublicacao, para: Estado, opcoes: { motivo?: string } = {}): Promise<ResultadoEstado> {
  let resultado: ResultadoEstado | undefined;
  await alterarManifesto(ref, async (manifesto) => {
    const pub = obterPublicacao(manifesto, ref.publicacao);
    const de = pub.estado;
    const dir = dirPublicacao(ref, pub);
    if (para === de) throw new ErroStudio(`${textoRef(ref)} já está "${ROTULO_ESTADO[para]}".`);
    if (para === "exportada") throw new ErroStudio("Uma peça só fica exportada pelo comando de exportação.", `Rode: npm run exportar -- ${textoRef(ref)}`);
    if (!TRANSICOES[de].includes(para)) {
      throw new ErroStudio(
        `Não é possível passar de "${ROTULO_ESTADO[de]}" para "${ROTULO_ESTADO[para]}".`,
        `A partir de "${ROTULO_ESTADO[de]}": ${TRANSICOES[de].map((e) => e).join(", ")}.`,
      );
    }

    const pendencias = await verificarPendencias(ref, manifesto, pub);
    const bloqueantes = pendencias.filter((p) => p.bloqueante);
    let versao: string | null = null;

    if (para === "bloqueada") {
      if (!opcoes.motivo) throw new ErroStudio("Informe o motivo do bloqueio.", `Ex.: npm run estado -- ${textoRef(ref)} bloqueada --motivo "preço pendente"`);
      pub.bloqueio = { motivo: opcoes.motivo, em: agoraIso(), estadoAnterior: de };
    } else if (de === "bloqueada") {
      pub.bloqueio = null;
    }

    if (para === "aguardando-aprovacao" || para === "aprovada") {
      if (bloqueantes.length) {
        throw new ErroStudio(
          `${textoRef(ref)} tem pendências que impedem a aprovação:\n${listar(bloqueantes)}`,
          `Resolva-as ou registre o bloqueio: npm run estado -- ${textoRef(ref)} bloqueada --motivo "…"`,
        );
      }
      const hash = await hashDoLayout(dir, pub);
      if (para === "aguardando-aprovacao") {
        const previa = pub.revisao.ultimaPrevia;
        if (!previa || previa.hash !== hash) {
          throw new ErroStudio("A prévia não corresponde ao layout atual.", `Gere de novo: npm run previa -- ${textoRef(ref)}`);
        }
        if (previa.erros > 0) {
          throw new ErroStudio(`A última prévia teve ${previa.erros} erro(s) técnico(s).`, `Veja: npm run previa -- ${textoRef(ref)}`);
        }
        versao = await salvarVersao(dir, "enviada-para-aprovacao", [
          { origem: path.join(dir, "layout"), nome: "layout" },
          { origem: path.join(dir, "briefing.md"), nome: "briefing.md" },
          { origem: dirPreviasPublicacao(ref, pub.id), nome: "previa" },
        ]);
        pub.revisao.submetida = { em: agoraIso(), hash };
        pub.revisao.aprovada = null;
      } else {
        if (!pub.revisao.submetida || pub.revisao.submetida.hash !== hash) {
          throw new ErroStudio(
            "O layout mudou depois de enviado para aprovação — a aprovação valeria para outra versão.",
            `Gere a prévia e envie de novo: npm run previa -- ${textoRef(ref)} && npm run estado -- ${textoRef(ref)} aguardando-aprovacao`,
          );
        }
        pub.revisao.aprovada = { em: agoraIso(), hash };
      }
    }

    if (para === "em-producao" || para === "planejada") {
      pub.revisao.submetida = null;
      pub.revisao.aprovada = null;
    }

    registrarEvento(pub, para, opcoes.motivo);
    resultado = { pub, pendencias, versao: versao ? exibir(versao) : null };
  });
  return resultado!;
}
