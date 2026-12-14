import { argumentos, exigir, rodar, saida } from "../src/cli";
import { gerarImagens } from "../src/imagens/geracao";

const USO = "npm run imagem:gerar -- <caminho/do/spec.json> [--executar] [--lote-autorizado]";

rodar(async () => {
  const { values, positionals } = argumentos(USO, {
    executar: { type: "boolean", default: false },
    "lote-autorizado": { type: "boolean", default: false },
  });
  const spec = exigir(positionals[0], USO);
  const r = await gerarImagens(spec, { executar: values.executar, loteAutorizado: values["lote-autorizado"] });
  const reg = r.registro;

  saida.titulo(r.modo === "simulacao" ? "SIMULAÇÃO — nenhuma chamada à API, nenhum crédito consumido" : "GERAÇÃO REAL");
  saida.info(`Requisição: ${JSON.stringify({ ...r.requisicao, prompt: `${String(r.requisicao.prompt).slice(0, 140)}…` }, null, 2).replace(/\n/g, "\n  ")}`);
  saida.info(`Estimativa: US$ ${reg.estimativaUSD.toFixed(2)} (${reg.baseEstimativa})`);
  for (const a of r.avisos) saida.aviso(a);

  if (r.falha) {
    saida.erro(`Falhou após ${reg.tentativas} tentativa(s): [${r.falha.tipo}${r.falha.status ? ` ${r.falha.status}` : ""}] ${r.falha.mensagem}`);
    saida.info(`→ ${r.falha.dica}`);
    saida.info(`Registro: logs/geracoes.jsonl (${reg.id})`);
    return 1;
  }
  saida.ok(`${r.arquivos.length} imagem(ns) ${r.modo === "simulacao" ? "de simulação " : ""}salva(s) — registro ${reg.id}`);
  saida.arquivos("arquivos", r.arquivos);
  if (r.modo === "real") {
    saida.info(
      reg.custoCalculadoUSD !== null
        ? `Custo calculado: US$ ${reg.custoCalculadoUSD.toFixed(4)} — ${reg.baseCusto}`
        : "Custo: a API não informou uso; o orçamento local conta a estimativa.",
    );
    saida.info("O controle local não substitui a cobrança oficial: https://platform.openai.com/usage");
  } else {
    saida.info("Para executar de verdade (após autorização do usuário): acrescente --executar");
  }
});
