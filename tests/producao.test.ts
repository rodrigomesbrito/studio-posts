import assert from "node:assert/strict";
import { appendFile, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import sharp from "sharp";
import { obterFormato } from "../src/config";
import { ErroStudio } from "../src/erros";
import { mudarEstado } from "../src/estados";
import { lerManifesto, obterPublicacao } from "../src/manifesto";
import { lerTabelaDados, verificarPendencias } from "../src/pendencias";
import { exportarPublicacoes, gerarPrevias } from "../src/producao";
import { comRenderizador } from "../src/render";
import { ambienteTemporario, CAMPANHA, campanhaDeTeste, publicacaoPronta } from "./ajuda";

async function dimensoes(arquivo: string): Promise<[number | undefined, number | undefined]> {
  const meta = await sharp(arquivo).metadata();
  return [meta.width, meta.height];
}

describe("dados aprovados e pendências", () => {
  it("lê a tabela de dados aprovados", () => {
    const dados = lerTabelaDados(`# Dados\n\n| Chave | Informação | Valor | Estado | Fonte |\n|---|---|---|---|---|\n| preco | Preço | 99 € | Verificado | tabela 2026 |\n| prazo | Prazo | — | pendente | — |\n`);
    assert.deepEqual(dados.map((d) => [d.chave, d.estado]), [["preco", "verificado"], ["prazo", "pendente"]]);
  });
});

describe("prévia, aprovação e exportação", () => {
  let ambiente: Awaited<ReturnType<typeof ambienteTemporario>>;
  before(async () => {
    ambiente = await ambienteTemporario();
    await campanhaDeTeste();
  });
  after(() => ambiente.limpar());

  it("exporta feed, carrossel e Story nas dimensões exatas", async () => {
    const feed = await publicacaoPronta("post", "feed");
    const carrossel = await publicacaoPronta("guia", "carrossel", { paginas: 3 });
    const story = await publicacaoPronta("convite", "story");

    const previas = await gerarPrevias(CAMPANHA);
    for (const r of previas) assert.deepEqual(r.erros, [], `${r.ref.publicacao}: ${r.erros.join("; ")}`);
    assert.equal(previas.find((r) => r.ref.publicacao === carrossel.ref.publicacao)?.arquivos.length, 3);

    for (const { ref } of [feed, carrossel, story]) {
      await mudarEstado(ref, "aguardando-aprovacao");
      await mudarEstado(ref, "aprovada");
    }
    const { resultados } = await exportarPublicacoes(CAMPANHA);
    for (const r of resultados) assert.deepEqual(r.erros, []);

    assert.deepEqual(await dimensoes(path.join(feed.dir, "final", "post.png")), [1080, 1350]);
    assert.deepEqual(await dimensoes(path.join(story.dir, "final", "story.png")), [1080, 1920]);
    const slides = (await readdir(path.join(carrossel.dir, "final"))).filter((f) => f.endsWith(".png")).sort();
    assert.deepEqual(slides, ["slide-01.png", "slide-02.png", "slide-03.png"]);
    for (const s of slides) assert.deepEqual(await dimensoes(path.join(carrossel.dir, "final", s)), [1080, 1350]);
    assert.equal((await readFile(path.join(feed.dir, "final", "legenda.md"), "utf8")).trim(), "Legenda aprovada de teste.");

    const m = await lerManifesto(CAMPANHA);
    assert.equal(obterPublicacao(m, feed.ref.publicacao).estado, "exportada");
  });

  it("não aprova sem prévia atualizada nem com layout alterado depois do envio", async () => {
    const { ref, dir } = await publicacaoPronta("alterada", "feed");
    await mudarEstado(ref, "em-producao");
    await assert.rejects(mudarEstado(ref, "aguardando-aprovacao"), /prévia não corresponde/);
    await gerarPrevias(CAMPANHA, [ref.publicacao]);
    await mudarEstado(ref, "aguardando-aprovacao");
    await appendFile(path.join(dir, "layout", "style.css"), "\n.slide { background: red; }\n");
    await assert.rejects(mudarEstado(ref, "aprovada"), /mudou depois de enviado/);
  });

  it("bloqueia aprovação com dado comercial pendente e exige motivo do bloqueio", async () => {
    const { ref } = await publicacaoPronta("oferta", "feed", { dados: ["preco"] });
    await gerarPrevias(CAMPANHA, [ref.publicacao]);
    await assert.rejects(mudarEstado(ref, "aguardando-aprovacao"), /dado "preco".*pendente/s);
    await assert.rejects(mudarEstado(ref, "bloqueada"), /motivo/);
    const r = await mudarEstado(ref, "bloqueada", { motivo: "preço pendente" });
    assert.equal(r.pub.bloqueio?.estadoAnterior, "em-producao");
  });

  it("[PENDENTE] no texto da arte bloqueia; em outras seções só avisa", async () => {
    const { ref, dir } = await publicacaoPronta("pendente", "feed");
    await writeFile(path.join(dir, "briefing.md"), "## Objetivo\n[PENDENTE]\n\n## Texto da arte\nOk\n\n## Legenda\nOk\n\n## CTA\nOk\n");
    const m = await lerManifesto(CAMPANHA);
    let p = await verificarPendencias(CAMPANHA, m, obterPublicacao(m, ref.publicacao));
    assert.deepEqual(p.map((x) => x.bloqueante), [false]);
    await writeFile(path.join(dir, "briefing.md"), "## Texto da arte\n[PENDENTE: título]\n\n## Legenda\nOk\n\n## CTA\nOk\n");
    p = await verificarPendencias(CAMPANHA, m, obterPublicacao(m, ref.publicacao));
    assert.deepEqual(p.map((x) => x.bloqueante), [true]);
  });

  it("só exporta peças aprovadas e guarda a versão final anterior", async () => {
    const { ref, dir } = await publicacaoPronta("reexporta", "feed");
    await assert.rejects(mudarEstado(ref, "exportada"), ErroStudio);
    const naoAprovada = await exportarPublicacoes(CAMPANHA, [ref.publicacao]);
    assert.match(naoAprovada.resultados[0]!.erros.join(" "), /só peças aprovadas/);

    await gerarPrevias(CAMPANHA, [ref.publicacao]);
    await mudarEstado(ref, "aguardando-aprovacao");
    await mudarEstado(ref, "aprovada");
    await exportarPublicacoes(CAMPANHA, [ref.publicacao]);
    await exportarPublicacoes(CAMPANHA, [ref.publicacao]);
    const versoes = await readdir(path.join(dir, "versoes"));
    assert.ok(versoes.some((v) => v.endsWith("final-anterior")), versoes.join(", "));
    assert.ok(versoes.some((v) => v.endsWith("enviada-para-aprovacao")));
  });
});

describe("diagnóstico de renderização", () => {
  let ambiente: Awaited<ReturnType<typeof ambienteTemporario>>;
  before(async () => {
    ambiente = await ambienteTemporario();
    await campanhaDeTeste();
  });
  after(() => ambiente.limpar());

  it("acusa imagem ausente, texto fora da arte e fora da área segura do Story", async () => {
    const quebrada = await publicacaoPronta("quebrada", "feed", { corpoSlide: '<img src="nao-existe.png" alt="">' });
    const vazando = await publicacaoPronta("vazando", "feed", {
      corpoSlide: '<h1 style="font-size:400px;white-space:nowrap">TEXTO MUITO LONGO</h1>',
    });
    const story = await publicacaoPronta("story-borda", "story", {
      corpoSlide: '<p style="position:absolute;top:-200px;left:0">Topo</p>',
    });
    const formatoStory = await obterFormato("story");
    const r = await comRenderizador(async (rend) => {
      const res = await gerarPrevias(CAMPANHA, [quebrada.ref.publicacao, vazando.ref.publicacao, story.ref.publicacao], rend);
      return res;
    });
    assert.match(r[0]!.erros.join(" "), /nao-existe\.png/);
    assert.match(r[1]!.avisos.join(" "), /texto ultrapassa a arte/);
    assert.match(r[2]!.avisos.join(" "), /fora da área segura/);
    assert.equal(formatoStory.areaSegura?.topo, 250);
  });

  it("recusa número de páginas incompatível com o formato", async () => {
    const { ref, dir } = await publicacaoPronta("duas-paginas", "feed");
    const indice = path.join(dir, "layout", "index.html");
    await writeFile(indice, (await readFile(indice, "utf8")).replace("</body>", '<section class="slide"></section></body>'));
    const [r] = await gerarPrevias(CAMPANHA, [ref.publicacao]);
    assert.match(r!.erros.join(" "), /precisa de 1–1 página/);
  });
});
