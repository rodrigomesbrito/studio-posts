import { argumentos, dataLocal, rodar, saida } from "../src/cli";
import { lerRef, textoRef } from "../src/caminhos";
import { configGeracao } from "../src/config";
import { lerRegistros, resumir, todosOsContainers } from "../src/imagens/registro";
import { lerManifesto } from "../src/manifesto";

const USO = "npm run consumo -- [marca[/campanha]]";
const usd = (v: number) => `US$ ${v.toFixed(2)}`;

rodar(async () => {
  const { positionals } = argumentos(USO, {});
  const filtro = positionals[0] ? lerRef(positionals[0]) : null;
  const config = await configGeracao();
  const containers = (await todosOsContainers()).filter(
    (c) => !filtro || (c.marca === filtro.marca && (!filtro.container || c.container === filtro.container)),
  );
  let total = 0;
  saida.titulo("Consumo OpenAI registrado localmente");
  for (const ref of containers) {
    const registros = await lerRegistros(ref);
    const r = resumir(registros);
    total += r.totalContabilUSD;
    if (!registros.length) continue;
    const { orcamento, nome } = await lerManifesto(ref);
    console.log(`\n${textoRef(ref)} — ${nome}`);
    saida.info(`Orçamento: ${usd(r.totalContabilUSD)} de ${usd(orcamento.limiteUSD)} (${((r.totalContabilUSD / orcamento.limiteUSD) * 100).toFixed(0)}%)`);
    saida.info(`Execuções reais: ${r.execucoesReais} (${r.falhas} falha(s)) · imagens: ${r.imagensGeradas} · simulações: ${r.simulacoes}`);
    saida.info(`Custo calculado a partir do uso da API: ${usd(r.custoCalculadoUSD)} · estimado sem dados de uso: ${usd(r.estimadoSemUsoUSD)}`);
    for (const reg of registros.slice(-5)) {
      saida.info(
        `${dataLocal(reg.em)}  ${reg.modo.padEnd(9)} ${reg.status.padEnd(8)} ${reg.modelo} ${reg.qualidade} ${reg.tamanho} ×${reg.n}  ` +
          `${reg.custoCalculadoUSD !== null ? usd(reg.custoCalculadoUSD) : reg.modo === "real" ? `~${usd(reg.estimativaUSD)}` : "—"}  ${reg.id}`,
      );
    }
  }
  console.log("");
  saida.info(`Total registrado: ${usd(total)} · limite global local: ${usd(config.limites.orcamentoGlobalUSD)}`);
  saida.info("Estes valores são calculados localmente (tokens × tabela de preços em config/geracao.json) e não são a fatura.");
  saida.info("Saldo, validade dos créditos e cobrança real: https://platform.openai.com/usage — configure também limites de gasto lá.");
});
