import { argumentos, exigir, lista, numero, rodar, saida } from "../src/cli";
import { exigirContainer, textoRef } from "../src/caminhos";
import { criarCampanha } from "../src/estrutura";

const USO =
  'npm run campanha:criar -- <marca>/<campanha> --nome "Nome" [--orcamento 20] [--fases interesse,confianca] [--plano caminho/do/planejamento.xlsx]';

rodar(async () => {
  const { values, positionals } = argumentos(USO, {
    nome: { type: "string" },
    orcamento: { type: "string" },
    fases: { type: "string" },
    plano: { type: "string" },
  });
  const ref = exigirContainer(exigir(positionals[0], USO));
  const rel = await criarCampanha({
    ref,
    nome: values.nome,
    orcamentoUSD: numero(values.orcamento, "--orcamento"),
    fases: lista(values.fases),
    plano: values.plano,
  });
  saida.ok(rel.criados.length ? `Campanha ${textoRef(ref)} pronta.` : `Campanha ${textoRef(ref)} já existia — nada foi alterado.`);
  saida.arquivos("criados", rel.criados);
  saida.arquivos("mantidos (já existiam)", rel.mantidos);
  if (rel.planoOriginal) saida.info("Planejamento original preservado. Próximo passo: analisar e estruturar plano-editorial.md.");
});
