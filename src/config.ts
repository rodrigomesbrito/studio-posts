import path from "node:path";
import { z } from "zod";
import { lerJson } from "./arquivos";
import { DIR_CONFIG } from "./caminhos";
import { ErroStudio } from "./erros";

export const QUALIDADES = ["low", "medium", "high", "xhigh", "max", "auto"] as const;
export const Qualidade = z.enum(QUALIDADES);
export type Qualidade = z.infer<typeof Qualidade>;

/** "auto" ou LARGURAxALTURA. As regras finas (múltiplos de 16, proporção) são validadas pela API. */
export const Tamanho = z.string().regex(/^(auto|\d{3,4}x\d{3,4})$/, "use 'auto' ou LARGURAxALTURA, ex.: 1024x1536");
export const FormatoImagem = z.enum(["png", "jpeg", "webp"]);

const Perfil = z.object({
  descricao: z.string().optional(),
  modelo: z.string().min(1),
  qualidade: Qualidade,
  tamanho: Tamanho,
  formatoSaida: FormatoImagem.default("png"),
});
export type Perfil = z.infer<typeof Perfil>;

const PrecoModelo = z.object({
  textoEntrada: z.number().nonnegative(),
  imagemEntrada: z.number().nonnegative(),
  imagemSaida: z.number().nonnegative(),
});
export type PrecoModelo = z.infer<typeof PrecoModelo>;

export const ConfigGeracao = z
  .object({
    perfilPadrao: z.string(),
    perfis: z.record(z.string(), Perfil),
    limites: z.object({
      imagensPorExecucao: z.number().int().min(1),
      imagensPorExecucaoMaximo: z.number().int().min(1).max(10),
      orcamentoGlobalUSD: z.number().positive(),
      orcamentoPadraoCampanhaUSD: z.number().positive(),
      alertaPercentual: z.number().min(1).max(100),
    }),
    estimativa: z.object({
      reservaPorImagemUSD: z.record(Qualidade, z.number().nonnegative()),
      reservaPorReferenciaUSD: z.number().nonnegative(),
    }),
    precos: z.object({
      fonte: z.string(),
      consultadoEm: z.string(),
      unidade: z.string(),
      modelos: z.record(z.string(), PrecoModelo),
    }),
    referencias: z.object({ ladoMaximoPx: z.number().int().min(256) }),
    api: z.object({
      timeoutSegundos: z.number().positive(),
      tentativas: z.number().int().min(1).max(5),
      esperaEntreTentativasSegundos: z.number().nonnegative(),
    }),
  })
  .refine((c) => c.perfilPadrao in c.perfis, { message: "perfilPadrao precisa existir em perfis" })
  .refine((c) => c.limites.imagensPorExecucao <= c.limites.imagensPorExecucaoMaximo, {
    message: "imagensPorExecucao não pode passar de imagensPorExecucaoMaximo",
  });
export type ConfigGeracao = z.infer<typeof ConfigGeracao>;

const Formato = z.object({
  nome: z.string(),
  largura: z.number().int().positive(),
  altura: z.number().int().positive(),
  pasta: z.string().regex(/^[a-z0-9-]+$/),
  prefixoId: z.string().regex(/^[a-z]*$/),
  arquivo: z.string().regex(/^[a-z0-9-]+$/),
  paginas: z.object({ minimo: z.number().int().min(1), maximo: z.number().int().min(1) }),
  paginasPadrao: z.number().int().min(1).optional(),
  areaSegura: z
    .object({ topo: z.number().int().min(0), base: z.number().int().min(0), laterais: z.number().int().min(0) })
    .optional(),
});
export type Formato = z.infer<typeof Formato> & { id: string };

export const ConfigExportacao = z.object({
  formatos: z.record(z.string().regex(/^[a-z0-9-]+$/), Formato),
  render: z.object({ timeoutMs: z.number().int().positive() }),
});
export type ConfigExportacao = z.infer<typeof ConfigExportacao>;

let cacheGeracao: ConfigGeracao | undefined;
let cacheExportacao: ConfigExportacao | undefined;

export async function configGeracao(): Promise<ConfigGeracao> {
  cacheGeracao ??= await lerJson(path.join(DIR_CONFIG, "geracao.json"), ConfigGeracao);
  return cacheGeracao;
}

export async function configExportacao(): Promise<ConfigExportacao> {
  cacheExportacao ??= await lerJson(path.join(DIR_CONFIG, "exportacao.json"), ConfigExportacao);
  return cacheExportacao;
}

export async function obterFormato(id: string): Promise<Formato> {
  const { formatos } = await configExportacao();
  const formato = formatos[id];
  if (!formato) {
    throw new ErroStudio(`Formato desconhecido: "${id}".`, `Formatos disponíveis: ${Object.keys(formatos).join(", ")}.`);
  }
  return { ...formato, id };
}

/** Preço do modelo; aceita snapshots datados (gpt-image-2.5-flare-2026-09-08 → gpt-image-2.5-flare). */
export function precoDoModelo(config: ConfigGeracao, modelo: string): PrecoModelo | null {
  return config.precos.modelos[modelo] ?? config.precos.modelos[modelo.replace(/-\d{4}-\d{2}-\d{2}$/, "")] ?? null;
}

/** CSS de dimensões e áreas seguras gerado a partir de config/exportacao.json (servido em /_studio/formatos.css). */
export async function cssDosFormatos(): Promise<string> {
  const { formatos } = await configExportacao();
  const linhas = ["/* Gerado a partir de config/exportacao.json — não editar. */"];
  for (const [id, f] of Object.entries(formatos)) {
    const s = f.areaSegura ?? { topo: 0, base: 0, laterais: 0 };
    linhas.push(
      `body[data-formato="${id}"] { --largura: ${f.largura}px; --altura: ${f.altura}px; ` +
        `--seguro-topo: ${s.topo}px; --seguro-base: ${s.base}px; --seguro-laterais: ${s.laterais}px; }`,
    );
  }
  return linhas.join("\n") + "\n";
}
