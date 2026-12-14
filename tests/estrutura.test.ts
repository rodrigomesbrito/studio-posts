import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { dirContainer, dirMarca } from "../src/caminhos";
import { comporSlides, criarCampanha, criarMarca, criarPublicacao, lerBlocosTemplate } from "../src/estrutura";
import { ErroStudio } from "../src/erros";
import { contarSlides } from "../src/layout";
import { lerManifesto } from "../src/manifesto";
import { ambienteTemporario, CAMPANHA } from "./ajuda";

describe("criação de marca, campanha e publicações", () => {
  let ambiente: Awaited<ReturnType<typeof ambienteTemporario>>;
  before(async () => (ambiente = await ambienteTemporario()));
  after(() => ambiente.limpar());

  it("cria a marca com identidade pendente e posts avulsos", async () => {
    const rel = await criarMarca({ id: "teste", nome: "Marca Teste" });
    const dir = dirMarca("teste");
    assert.ok(rel.criados.includes(path.join(dir, "identidade.md")));
    assert.match(await readFile(path.join(dir, "identidade.md"), "utf8"), /\[PENDENTE\]/);
    const avulsos = await lerManifesto({ marca: "teste", container: "avulsos" });
    assert.equal(avulsos.tipo, "avulsos");
  });

  it("não sobrescreve nada ao rodar de novo", async () => {
    const identidade = path.join(dirMarca("teste"), "identidade.md");
    await writeFile(identidade, "# Identidade oficial — não apagar\n");
    const rel = await criarMarca({ id: "teste", nome: "Outro nome" });
    assert.equal(rel.criados.length, 0);
    assert.equal(await readFile(identidade, "utf8"), "# Identidade oficial — não apagar\n");
  });

  it("exige marca existente e reserva o id avulsos", async () => {
    await assert.rejects(criarCampanha({ ref: { marca: "nao-existe", container: "x" } }), ErroStudio);
    await assert.rejects(criarCampanha({ ref: { marca: "teste", container: "avulsos" } }), ErroStudio);
  });

  it("preserva o planejamento original e registra a origem", async () => {
    const plano = path.join(ambiente.dir, "plano.csv");
    await writeFile(plano, "data;post\n2026-11-20;teaser\n");
    const rel = await criarCampanha({ ref: CAMPANHA, nome: "Campanha Teste", plano, fases: ["interesse", "conversao"] });
    assert.ok(rel.planoOriginal);
    assert.equal(await readFile(rel.planoOriginal!, "utf8"), "data;post\n2026-11-20;teaser\n");
    const editorial = await readFile(path.join(dirContainer(CAMPANHA), "plano-editorial.md"), "utf8");
    assert.match(editorial, /plano-original\/plano\.csv.*sha256/);
  });

  it("numera publicações por formato e cria briefing + layout", async () => {
    const a = await criarPublicacao({ ref: CAMPANHA, slug: "teaser", formato: "feed", familia: "teaser", fase: "interesse" });
    const b = await criarPublicacao({ ref: CAMPANHA, slug: "guia", formato: "carrossel", familia: "informativo", paginas: 7 });
    const c = await criarPublicacao({ ref: CAMPANHA, slug: "convite", formato: "story", familia: "promocional" });
    assert.deepEqual([a.pub.id, b.pub.id, c.pub.id], ["01-teaser", "02-guia", "s01-convite"]);
    assert.equal(c.pub.caminho, "pecas/stories/s01-convite");

    const html = await readFile(path.join(dirContainer(CAMPANHA), b.pub.caminho, "layout", "index.html"), "utf8");
    assert.equal(contarSlides(html), 7);
    assert.match(html, /data-formato="carrossel"/);
    assert.match(html, /\/marcas\/teste\/campanhas\/campanha-teste\/campanha\.css/);
    assert.match(html, /<html lang="pt-PT">/);
    const briefing = await readFile(path.join(dirContainer(CAMPANHA), b.pub.caminho, "briefing.md"), "utf8");
    assert.match(briefing, /### Slide 7/);

    const m = await lerManifesto(CAMPANHA);
    assert.deepEqual(m.publicacoes.map((p) => p.estado), ["planejada", "planejada", "planejada"]);
  });

  it("transforma um post em Story reaproveitando layout e briefing", async () => {
    const r = await criarPublicacao({ ref: CAMPANHA, slug: "teaser-story", formato: "story", base: { ...CAMPANHA, publicacao: "01-teaser" } });
    assert.equal(r.pub.familia, "teaser");
    assert.deepEqual(r.pub.dependencias.publicacoes, ["01-teaser"]);
    const html = await readFile(path.join(dirContainer(CAMPANHA), r.pub.caminho, "layout", "index.html"), "utf8");
    assert.match(html, /data-formato="story"/);
  });

  it("valida páginas, fase e data", async () => {
    await assert.rejects(criarPublicacao({ ref: CAMPANHA, slug: "x", formato: "carrossel", familia: "informativo", paginas: 1 }), /aceita de 2/);
    await assert.rejects(criarPublicacao({ ref: CAMPANHA, slug: "x", formato: "feed", familia: "teaser", fase: "inexistente" }), /Fase/);
    await assert.rejects(criarPublicacao({ ref: CAMPANHA, slug: "x", formato: "feed", familia: "teaser", data: "20/11" }), /Data inválida/);
    await assert.rejects(criarPublicacao({ ref: CAMPANHA, slug: "x", formato: "outdoor", familia: "teaser" }), /Formato desconhecido/);
    await assert.rejects(criarPublicacao({ ref: CAMPANHA, slug: "x", formato: "feed", familia: "nao-existe" }), /Família/);
  });

  it("compõe capa, miolo e fecho nos templates", async () => {
    const blocos = await lerBlocosTemplate("informativo");
    const html = comporSlides(blocos, 4);
    assert.equal(contarSlides(html), 4);
    assert.match(html, /informativo--capa[\s\S]*informativo--conteudo[\s\S]*informativo--conteudo[\s\S]*informativo--fecho/);
    assert.match(html, /4\/4/);
    for (const familia of ["teaser", "institucional", "promocional"]) {
      assert.equal(contarSlides(comporSlides(await lerBlocosTemplate(familia), 1)), 1);
    }
  });
});
