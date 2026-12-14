import assert from "node:assert/strict";
import { appendFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import sharp from "sharp";
import { dirContainer } from "../src/caminhos";
import { aprovarImagem } from "../src/imagens/aprovacao";
import { validar } from "../src/validacao";
import { ambienteTemporario, CAMPANHA, campanhaDeTeste, publicacaoPronta } from "./ajuda";

describe("validação", () => {
  let ambiente: Awaited<ReturnType<typeof ambienteTemporario>>;
  before(async () => {
    ambiente = await ambienteTemporario();
    await campanhaDeTeste();
  });
  after(() => ambiente.limpar());

  const mensagens = async () => (await validar({ marca: CAMPANHA.marca })).map((p) => `${p.nivel}: ${p.mensagem}`).join("\n");

  it("uma campanha recém-criada é válida", async () => {
    await publicacaoPronta("ok", "feed");
    assert.doesNotMatch(await mensagens(), /^erro/m);
  });

  it("aponta arquivos referenciados que não existem", async () => {
    const { dir } = await publicacaoPronta("sem-imagem", "feed", { corpoSlide: '<img src="/marcas/teste/nada.png" alt="">' });
    await appendFile(path.join(dir, "layout", "style.css"), '\n.x { background: url("textura.png"); }\n');
    const texto = await mensagens();
    assert.match(texto, /erro: arquivo referenciado não existe: \/marcas\/teste\/nada\.png/);
    assert.match(texto, /erro: arquivo referenciado não existe: textura\.png/);
  });

  it("aponta asset aprovado modificado e pasta fora do manifesto", async () => {
    const original = path.join(dirContainer(CAMPANHA), "assets", "rascunhos", "foto.png");
    await writeFile(original, await sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } }).png().toBuffer());
    const { destino } = await aprovarImagem({ arquivo: original, nome: "foto", origem: "teste" });
    await appendFile(destino, "alterado");
    await mkdir(path.join(dirContainer(CAMPANHA), "pecas", "feed", "99-orfa"), { recursive: true });
    const texto = await mensagens();
    assert.match(texto, /erro: asset aprovado "foto" foi modificado/);
    assert.match(texto, /aviso: pasta fora do manifesto/);
  });

  it("acusa uso de arquivo de referências (inspiração) numa peça", async () => {
    await mkdir(path.join(dirContainer(CAMPANHA), "referencias"), { recursive: true });
    await writeFile(path.join(dirContainer(CAMPANHA), "referencias", "insp.png"), "x");
    await publicacaoPronta("copia", "feed", { corpoSlide: '<img src="/marcas/teste/campanhas/campanha-teste/referencias/insp.png" alt="">' });
    assert.match(await mensagens(), /usa um arquivo de referencias\//);
  });
});
