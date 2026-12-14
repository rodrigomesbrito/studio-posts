import path from "node:path";
import { z } from "zod";
import { escreverJson, existe, lerJson } from "./arquivos";
import { dirContainer, ID_AVULSOS, textoRef, type RefContainer } from "./caminhos";
import { ErroStudio } from "./erros";

export const ESTADOS = [
  "planejada",
  "em-producao",
  "aguardando-aprovacao",
  "aprovada",
  "exportada",
  "bloqueada",
] as const;
export const Estado = z.enum(ESTADOS);
export type Estado = z.infer<typeof Estado>;

export const ROTULO_ESTADO: Record<Estado, string> = {
  planejada: "Planejada",
  "em-producao": "Em produção",
  "aguardando-aprovacao": "Aguardando aprovação",
  aprovada: "Aprovada",
  exportada: "Exportada",
  bloqueada: "Bloqueada",
};

const Id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const Marco = z.object({ em: z.string(), hash: z.string() });

const Publicacao = z.object({
  id: Id,
  formato: Id,
  familia: Id,
  /** Relativo à pasta do container. */
  caminho: z.string(),
  fase: z.string().nullable().default(null),
  data: z.string().nullable().default(null),
  estado: Estado,
  dependencias: z
    .object({
      /** Chaves de dados-aprovados.md que a peça usa (preços, prazos…). */
      dados: z.array(z.string()).default([]),
      /** Publicações que precisam estar aprovadas antes desta. */
      publicacoes: z.array(Id).default([]),
    })
    .default({ dados: [], publicacoes: [] }),
  revisao: z
    .object({
      ultimaPrevia: Marco.extend({ erros: z.number().int(), avisos: z.number().int() }).nullable().default(null),
      submetida: Marco.nullable().default(null),
      aprovada: Marco.nullable().default(null),
      exportada: Marco.extend({ arquivos: z.array(z.string()) }).nullable().default(null),
    })
    .default({ ultimaPrevia: null, submetida: null, aprovada: null, exportada: null }),
  bloqueio: z.object({ motivo: z.string(), em: z.string(), estadoAnterior: Estado }).nullable().default(null),
  historico: z
    .array(z.object({ em: z.string(), de: Estado.nullable(), para: Estado, motivo: z.string().optional() }))
    .default([]),
});
export type Publicacao = z.infer<typeof Publicacao>;

export const TIPOS_ASSET = ["imagem-gerada", "foto", "textura", "grafismo", "logo", "original", "outro"] as const;

const Asset = z.object({
  id: Id,
  /** Relativo à pasta do container. */
  arquivo: z.string(),
  tipo: z.enum(TIPOS_ASSET),
  origem: z.string().min(1),
  geracaoId: z.string().nullable(),
  /** false = só referência interna, não pode ir para uma peça final. */
  publicavel: z.boolean(),
  aprovadoEm: z.string(),
  sha256: z.string(),
  notas: z.string().optional(),
});
export type Asset = z.infer<typeof Asset>;

export const Manifesto = z
  .object({
    versao: z.literal(1),
    tipo: z.enum(["campanha", "avulsos"]),
    marca: Id,
    id: Id,
    nome: z.string().min(1),
    criadoEm: z.string(),
    documentos: z.record(z.string(), z.string()),
    orcamento: z.object({ limiteUSD: z.number().positive() }),
    fases: z.array(z.string()).default([]),
    assets: z.array(Asset).default([]),
    publicacoes: z.array(Publicacao).default([]),
  })
  .superRefine((m, ctx) => {
    for (const [lista, rotulo] of [
      [m.publicacoes.map((p) => p.id), "publicação"],
      [m.assets.map((a) => a.id), "asset"],
    ] as const) {
      const vistos = new Set<string>();
      for (const id of lista) {
        if (vistos.has(id)) ctx.addIssue({ code: "custom", message: `Id de ${rotulo} repetido: ${id}` });
        vistos.add(id);
      }
    }
  });
export type Manifesto = z.infer<typeof Manifesto>;

export function caminhoManifesto(ref: RefContainer): string {
  return path.join(dirContainer(ref), "manifesto.json");
}

export async function lerManifesto(ref: RefContainer): Promise<Manifesto> {
  const arquivo = caminhoManifesto(ref);
  if (!(await existe(arquivo))) {
    const comando =
      ref.container === ID_AVULSOS ? `npm run marca:criar -- ${ref.marca}` : `npm run campanha:criar -- ${textoRef(ref)}`;
    throw new ErroStudio(`Não encontrei ${textoRef(ref)}.`, `Crie com: ${comando}`);
  }
  return lerJson(arquivo, Manifesto);
}

export async function salvarManifesto(ref: RefContainer, manifesto: Manifesto): Promise<void> {
  await escreverJson(caminhoManifesto(ref), Manifesto.parse(manifesto));
}

/** Lê, aplica a alteração, valida e grava. */
export async function alterarManifesto(
  ref: RefContainer,
  alterar: (m: Manifesto) => void | Promise<void>,
): Promise<Manifesto> {
  const manifesto = await lerManifesto(ref);
  await alterar(manifesto);
  await salvarManifesto(ref, manifesto);
  return manifesto;
}

export function obterPublicacao(manifesto: Manifesto, id: string): Publicacao {
  const pub = manifesto.publicacoes.find((p) => p.id === id);
  if (!pub) {
    const ids = manifesto.publicacoes.map((p) => p.id);
    throw new ErroStudio(
      `Publicação "${id}" não existe em ${manifesto.marca}/${manifesto.id}.`,
      ids.length ? `Publicações existentes: ${ids.join(", ")}` : "Ainda não há publicações. Crie com npm run peca:criar.",
    );
  }
  return pub;
}

export function dirPublicacao(ref: RefContainer, pub: Publicacao): string {
  return path.join(dirContainer(ref), pub.caminho);
}

/** Muda o estado e registra a transição no histórico. As regras de transição ficam em estados.ts. */
export function registrarEvento(pub: Publicacao, para: Estado, motivo?: string): void {
  pub.historico.push({ em: new Date().toISOString(), de: pub.estado, para, ...(motivo ? { motivo } : {}) });
  pub.estado = para;
}
