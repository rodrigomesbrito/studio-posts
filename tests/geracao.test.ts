import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";
import sharp from "sharp";
import { dirContainer } from "../src/caminhos";
import { ErroStudio } from "../src/erros";
import { aprovarImagem } from "../src/imagens/aprovacao";
import { classificarFalha, criarClienteOpenAI, type ClienteImagens } from "../src/imagens/cliente";
import { gerarImagens, INSTRUCAO_SEM_TEXTO } from "../src/imagens/geracao";
import { caminhoRegistro, custoContabil, lerRegistros } from "../src/imagens/registro";
import { configGeracao } from "../src/config";
import { lerManifesto } from "../src/manifesto";
import { ambienteTemporario, CAMPANHA, campanhaDeTeste } from "./ajuda";

const CHAVE_FALSA = "sk-teste-0000000000000000000000000000";

async function png(largura = 64, altura = 96): Promise<string> {
  const buffer = await sharp({ create: { width: largura, height: altura, channels: 3, background: "#336699" } }).png().toBuffer();
  return buffer.toString("base64");
}

/** Cliente falso: registra chamadas e devolve respostas/erros programados. Nunca usa rede. */
function clienteFalso(respostas: Array<() => Promise<unknown>>): ClienteImagens & { chamadas: { tipo: string; params: Record<string, unknown> }[] } {
  const chamadas: { tipo: string; params: Record<string, unknown> }[] = [];
  const proxima = async (tipo: string, params: unknown) => {
    chamadas.push({ tipo, params: params as Record<string, unknown> });
    const r = respostas.shift();
    if (!r) throw new Error("sem resposta programada");
    return { resposta: (await r()) as never, requestId: "req_teste" };
  };
  return { chamadas, gerar: (p) => proxima("gerar", p), editar: (p) => proxima("editar", p) };
}

const erroApi = (status: number, code: string, message: string) => Object.assign(new Error(message), { status, code });

describe("geração de imagens (sem chamadas pagas)", () => {
  let ambiente: Awaited<ReturnType<typeof ambienteTemporario>>;
  let specs: string;

  async function spec(nome: string, extra: Record<string, unknown> = {}): Promise<string> {
    const arquivo = path.join(specs, `${nome}.json`);
    await writeFile(arquivo, JSON.stringify({ nome, objetivo: "teste", prompt: "Fotografia editorial de uma sala de aula vazia.", ...extra }));
    return arquivo;
  }

  before(async () => {
    ambiente = await ambienteTemporario();
    await campanhaDeTeste(1);
    specs = path.join(dirContainer(CAMPANHA), "assets", "prompts");
    await mkdir(specs, { recursive: true });
  });
  beforeEach(() => {
    process.env.OPENAI_API_KEY = CHAVE_FALSA;
  });
  after(() => ambiente.limpar());

  it("simulação é o padrão: cria marcadores, registra e não cria cliente", async () => {
    const r = await gerarImagens(await spec("simulada", { n: 2 }));
    assert.equal(r.modo, "simulacao");
    assert.equal(r.arquivos.length, 2);
    assert.ok(r.arquivos.every((a) => a.endsWith(".simulacao.png")));
    const [registro] = await lerRegistros(CAMPANHA);
    assert.equal(registro?.status, "simulado");
    assert.equal(custoContabil(registro!), 0);
    assert.ok(registro!.prompt.endsWith(INSTRUCAO_SEM_TEXTO), "imagem sem texto por padrão");
  });

  it("o cliente real está bloqueado nos testes", async () => {
    assert.throws(() => criarClienteOpenAI({} as never), /bloqueadas/);
    await assert.rejects(gerarImagens(await spec("bloqueada"), { executar: true }), /bloqueadas/);
  });

  it("execução real (cliente falso): salva imagens, calcula custo pelo uso e registra metadados", async () => {
    const b64 = await png();
    const cliente = clienteFalso([
      async () => ({
        created: 1,
        data: [{ b64_json: b64 }],
        usage: { input_tokens: 100, input_tokens_details: { text_tokens: 100, image_tokens: 0 }, output_tokens: 1000, total_tokens: 1100 },
      }),
    ]);
    const r = await gerarImagens(await spec("real", { perfil: "producao" }), { executar: true, cliente });
    assert.equal(r.modo, "real");
    assert.equal(cliente.chamadas[0]?.tipo, "gerar");
    assert.equal(cliente.chamadas[0]?.params.model, "gpt-image-2.5-sunburst");
    assert.equal(r.arquivos.length, 1);
    assert.equal((await sharp(r.arquivos[0]!).metadata()).width, 64);
    // 100 × $5/M + 1000 × $30/M = 0.0005 + 0.03
    assert.equal(r.registro.custoCalculadoUSD, 0.0305);
    assert.equal(r.registro.requestId, "req_teste");
    assert.match(r.registro.baseCusto ?? "", /não é o valor faturado/);
  });

  it("referências viram edição com as imagens anexadas e origem registrada", async () => {
    const ref = path.join(dirContainer(CAMPANHA), "referencias", "luz.png");
    await mkdir(path.dirname(ref), { recursive: true });
    await writeFile(ref, Buffer.from(await png(3000, 2000), "base64"));
    const cliente = clienteFalso([async () => ({ created: 1, data: [{ b64_json: await png() }] })]);
    const r = await gerarImagens(
      await spec("com-referencia", { referencias: [{ arquivo: "referencias/luz.png", finalidade: "iluminação lateral", origem: "foto própria" }] }),
      { executar: true, cliente },
    );
    assert.equal(cliente.chamadas[0]?.tipo, "editar");
    assert.equal((cliente.chamadas[0]?.params.image as unknown[]).length, 1);
    assert.equal(r.registro.referencias[0]?.finalidade, "iluminação lateral");
    assert.match(r.registro.referencias[0]!.enviadoComo, /1536x1024/, "referência reduzida antes do envio");
    assert.ok(r.avisos.some((a) => a.includes("não trouxe dados de uso")));
  });

  it("repete em limite de taxa (429) e registra as tentativas", async () => {
    const cliente = clienteFalso([
      async () => {
        throw erroApi(429, "rate_limit_exceeded", "Rate limit");
      },
      async () => ({ created: 1, data: [{ b64_json: await png() }] }),
    ]);
    const r = await gerarImagens(await spec("retry"), { executar: true, cliente, esperar: async () => {} });
    assert.equal(r.registro.status, "sucesso");
    assert.equal(r.registro.tentativas, 2);
    assert.equal(r.registro.falhasAnteriores[0]?.tipo, "limite");
  });

  it("não repete sem créditos e nunca registra a chave", async () => {
    const cliente = clienteFalso([
      async () => {
        throw erroApi(429, "insufficient_quota", `You exceeded your quota (key ${CHAVE_FALSA})`);
      },
    ]);
    const r = await gerarImagens(await spec("sem-credito"), { executar: true, cliente, esperar: async () => {} });
    assert.equal(r.falha?.tipo, "cota");
    assert.equal(r.registro.tentativas, 1);
    const log = await readFile(caminhoRegistro(CAMPANHA), "utf8");
    assert.ok(!log.includes(CHAVE_FALSA), "a chave não pode aparecer no registro");
    assert.match(log, /sk-\*\*\*/);
  });

  it("timeout não é repetido e conta a estimativa no orçamento", async () => {
    const timeout = new (class APIConnectionTimeoutError extends Error {})("Request timed out.");
    const cliente = clienteFalso([
      async () => {
        throw timeout;
      },
    ]);
    const r = await gerarImagens(await spec("timeout"), { executar: true, cliente, esperar: async () => {} });
    assert.equal(r.falha?.tipo, "timeout");
    assert.equal(custoContabil(r.registro), r.registro.estimativaUSD);
  });

  it("exige autorização para lotes e respeita o orçamento", async () => {
    const config = await configGeracao();
    await assert.rejects(gerarImagens(await spec("lote", { n: config.limites.imagensPorExecucao + 1 })), (e: ErroStudio) => /--lote-autorizado/.test(e.dica ?? ""));
    // Orçamento da campanha de teste: US$ 1. xhigh sem histórico = reserva 0.80/imagem → 2 imagens estouram.
    await assert.rejects(gerarImagens(await spec("caro", { perfil: "producao", qualidade: "xhigh", n: 2 })), /Orçamento .* insuficiente/);
  });

  it("classifica erros comuns da API", () => {
    assert.equal(classificarFalha(erroApi(401, "invalid_api_key", "bad key")).tipo, "autenticacao");
    assert.equal(classificarFalha(erroApi(403, "", "verify org")).tipo, "permissao");
    assert.equal(classificarFalha(erroApi(400, "moderation_blocked", "blocked")).tipo, "moderacao");
    assert.equal(classificarFalha(erroApi(503, "", "unavailable")).repetir, true);
  });

  it("aprova imagem gerada sem sobrescrever e recusa simulações", async () => {
    const cliente = clienteFalso([async () => ({ created: 1, data: [{ b64_json: await png() }] })]);
    const r = await gerarImagens(await spec("escolhida"), { executar: true, cliente });
    const aprovado = await aprovarImagem({ arquivo: r.arquivos[0]!, nome: "fundo-hero" });
    assert.equal(aprovado.asset.tipo, "imagem-gerada");
    assert.equal(aprovado.asset.geracaoId, r.registro.id);
    await assert.rejects(aprovarImagem({ arquivo: r.arquivos[0]!, nome: "fundo-hero" }), /Já existe/);

    const sim = await gerarImagens(await spec("rascunho"));
    await assert.rejects(aprovarImagem({ arquivo: sim.arquivos[0]!, nome: "rascunho" }), /simulação/);

    const externa = path.join(dirContainer(CAMPANHA), "assets", "rascunhos", "foto.png");
    await writeFile(externa, Buffer.from(await png(), "base64"));
    await assert.rejects(aprovarImagem({ arquivo: externa, nome: "foto" }), ErroStudio);
    await aprovarImagem({ arquivo: externa, nome: "foto", origem: "foto enviada pela marca" });
    const m = await lerManifesto(CAMPANHA);
    assert.deepEqual(m.assets.map((a) => a.id), ["fundo-hero", "foto"]);
  });

  it("a estimativa passa a usar o histórico real", async () => {
    const r = await gerarImagens(await spec("estimativa", { perfil: "producao" }));
    assert.match(r.registro.baseEstimativa, /média de 1 geração/);
    assert.equal(r.registro.estimativaUSD, 0.0305);
  });
});
