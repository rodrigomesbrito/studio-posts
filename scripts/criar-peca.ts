import { argumentos, exigir, lista, numero, rodar, saida } from "../src/cli";
import { exigirContainer, exigirPublicacao, textoRef } from "../src/caminhos";
import { criarPublicacao } from "../src/estrutura";

const USO =
  "npm run peca:criar -- <marca>/<campanha|avulsos> --slug teaser --formato feed|carrossel|story --familia teaser|institucional|informativo|promocional " +
  "[--paginas 7] [--fase interesse] [--data AAAA-MM-DD] [--dados chave1,chave2] [--base marca/campanha/publicacao]";

rodar(async () => {
  const { values, positionals } = argumentos(USO, {
    slug: { type: "string" },
    formato: { type: "string" },
    familia: { type: "string" },
    paginas: { type: "string" },
    fase: { type: "string" },
    data: { type: "string" },
    dados: { type: "string" },
    base: { type: "string" },
  });
  const ref = exigirContainer(exigir(positionals[0], USO));
  const resultado = await criarPublicacao({
    ref,
    slug: exigir(values.slug, USO),
    formato: exigir(values.formato, USO),
    familia: values.familia,
    paginas: numero(values.paginas, "--paginas"),
    fase: values.fase ?? null,
    data: values.data ?? null,
    dados: lista(values.dados),
    base: values.base ? exigirPublicacao(values.base) : undefined,
  });
  saida.ok(`Publicação ${textoRef(resultado.ref)} criada (${resultado.pub.formato}, ${resultado.pub.familia}, estado planejada).`);
  saida.arquivos("criados", resultado.criados);
  saida.info("Próximo passo: preencher briefing.md e ajustar layout/index.html + style.css; depois npm run previa.");
});
