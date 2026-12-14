import assert from "node:assert/strict";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import {
  DIR_TEMPLATES,
  dirContainer,
  exigirPublicacao,
  lerRef,
  localizarArquivo,
  paraId,
  resolverDentro,
  urlLocal,
  validarId,
} from "../src/caminhos";
import { cssDosFormatos, configExportacao, configGeracao, precoDoModelo } from "../src/config";
import { ErroStudio } from "../src/erros";
import { ambienteTemporario } from "./ajuda";

describe("caminhos e referências", () => {
  let ambiente: Awaited<ReturnType<typeof ambienteTemporario>>;
  before(async () => (ambiente = await ambienteTemporario()));
  after(() => ambiente.limpar());

  it("interpreta marca, campanha e publicação", () => {
    assert.deepEqual(lerRef("conclusao"), { marca: "conclusao", container: undefined, publicacao: undefined });
    assert.deepEqual(exigirPublicacao("conclusao/black-friday-2026/01-teaser"), {
      marca: "conclusao",
      container: "black-friday-2026",
      publicacao: "01-teaser",
    });
  });

  it("recusa ids com acento, maiúsculas ou espaços", () => {
    for (const id of ["Conclusão", "black friday", "a/b/c/d", "-x"]) {
      assert.throws(() => (id.includes("/") ? lerRef(id) : validarId(id, "Id")), ErroStudio);
    }
    assert.equal(paraId("Black Friday 2026 — Conclusão"), "black-friday-2026-conclusao");
  });

  it("separa campanhas de posts avulsos", () => {
    assert.ok(dirContainer({ marca: "m", container: "avulsos" }).endsWith(path.join("marcas", "m", "posts-avulsos")));
    assert.ok(dirContainer({ marca: "m", container: "bf" }).endsWith(path.join("marcas", "m", "campanhas", "bf")));
  });

  it("não deixa caminhos escaparem da pasta base", () => {
    assert.throws(() => resolverDentro("/tmp/base", "../fora.png"), ErroStudio);
    assert.equal(resolverDentro("/tmp/base", "assets/x.png"), "/tmp/base/assets/x.png");
  });

  it("localiza container e publicação a partir de um arquivo", () => {
    const spec = path.join(ambiente.dir, "marcas", "m", "campanhas", "bf", "pecas", "feed", "01-teaser", "prompts", "fundo.json");
    assert.deepEqual(localizarArquivo(spec), { ref: { marca: "m", container: "bf" }, publicacao: "01-teaser" });
    const compartilhado = path.join(ambiente.dir, "marcas", "m", "posts-avulsos", "assets", "prompts", "x.json");
    assert.deepEqual(localizarArquivo(compartilhado), { ref: { marca: "m", container: "avulsos" }, publicacao: null });
  });

  it("gera URLs do servidor local para conteúdo e templates", () => {
    assert.equal(urlLocal(path.join(ambiente.dir, "marcas", "m", "a b.png")), "/marcas/m/a%20b.png");
    assert.equal(urlLocal(path.join(DIR_TEMPLATES, "base", "base.css")), "/templates/base/base.css");
  });
});

describe("configuração", () => {
  it("config/geracao.json e config/exportacao.json são válidos", async () => {
    const geracao = await configGeracao();
    assert.ok(geracao.perfis[geracao.perfilPadrao]);
    const { formatos } = await configExportacao();
    assert.deepEqual([formatos.feed?.largura, formatos.feed?.altura], [1080, 1350]);
    assert.deepEqual([formatos.story?.largura, formatos.story?.altura], [1080, 1920]);
    assert.ok((formatos.carrossel?.paginas.minimo ?? 0) >= 2);
  });

  it("gera o CSS de dimensões a partir da configuração", async () => {
    const css = await cssDosFormatos();
    assert.match(css, /body\[data-formato="story"\] \{ --largura: 1080px; --altura: 1920px; --seguro-topo: 250px/);
  });

  it("encontra preço de snapshots datados", async () => {
    const config = await configGeracao();
    assert.deepEqual(precoDoModelo(config, "gpt-image-2.5-flare-2026-09-08"), precoDoModelo(config, "gpt-image-2.5-flare"));
    assert.equal(precoDoModelo(config, "modelo-inexistente"), null);
  });
});
