import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { dirContainer, type RefContainer, type RefPublicacao } from "../src/caminhos";
import { criarCampanha, criarMarca, criarPublicacao } from "../src/estrutura";
import { dirPublicacao, lerManifesto, obterPublicacao } from "../src/manifesto";

// Nenhum teste pode chegar à API paga, mesmo se rodado fora do npm test.
process.env.STUDIO_BLOQUEAR_API = "1";

/** Pasta de conteúdo descartável: marcas/ dos testes nunca tocam no projeto real. */
export async function ambienteTemporario(): Promise<{ dir: string; limpar: () => Promise<void> }> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "studio-posts-teste-"));
  process.env.STUDIO_CONTEUDO = dir;
  return { dir, limpar: () => rm(dir, { recursive: true, force: true }) };
}

export const CAMPANHA: RefContainer = { marca: "teste", container: "campanha-teste" };

export async function campanhaDeTeste(orcamentoUSD = 5): Promise<RefContainer> {
  await criarMarca({ id: CAMPANHA.marca, nome: "Marca Teste", idioma: "pt-PT" });
  await criarCampanha({ ref: CAMPANHA, nome: "Campanha Teste", orcamentoUSD, fases: ["interesse", "conversao"] });
  await writeFile(
    path.join(dirContainer(CAMPANHA), "dados-aprovados.md"),
    `| Chave | Informação | Valor | Estado | Fonte |
|---|---|---|---|---|
| data-evento | Data do evento | 1 de dezembro | verificado | teste |
| preco | Preço | — | pendente | — |
`,
  );
  return CAMPANHA;
}

/** Cria uma publicação com layout e briefing completos (sem [PENDENTE]). */
export async function publicacaoPronta(
  slug: string,
  formato: "feed" | "carrossel" | "story",
  opcoes: { paginas?: number; dados?: string[]; corpoSlide?: string } = {},
): Promise<{ ref: RefPublicacao; dir: string }> {
  const { ref } = await criarPublicacao({ ref: CAMPANHA, slug, formato, familia: "teaser", paginas: opcoes.paginas, dados: opcoes.dados });
  const manifesto = await lerManifesto(CAMPANHA);
  const dir = dirPublicacao(CAMPANHA, obterPublicacao(manifesto, ref.publicacao));
  const paginas = formato === "feed" ? 1 : (opcoes.paginas ?? (formato === "carrossel" ? 5 : 1));
  const slides = Array.from(
    { length: paginas },
    (_, i) => `<section class="slide"><div class="area">${opcoes.corpoSlide ?? `<h1>Página ${i + 1}</h1><p>Texto aprovado.</p>`}</div></section>`,
  ).join("\n");
  await writeFile(
    path.join(dir, "layout", "index.html"),
    `<!doctype html><html lang="pt-PT"><head><meta charset="utf-8">
<link rel="stylesheet" href="/_studio/formatos.css"><link rel="stylesheet" href="/templates/base/base.css"><link rel="stylesheet" href="style.css">
</head><body data-formato="${formato}">${slides}</body></html>`,
  );
  await writeFile(
    path.join(dir, "briefing.md"),
    `# ${ref.publicacao}\n\n## Objetivo\nTeste.\n\n## Texto da arte\nPágina 1\n\n## Legenda\nLegenda aprovada de teste.\n\n## CTA\nSaiba mais.\n`,
  );
  return { ref, dir };
}
