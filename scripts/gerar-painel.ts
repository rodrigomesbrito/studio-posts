import { argumentos, rodar, saida } from "../src/cli";
import { exibir, exigirContainer } from "../src/caminhos";
import { gerarPaineis } from "../src/painel";
import { comRenderizador } from "../src/render";

const USO = "npm run painel -- [marca/campanha] [--imagem]";

rodar(async () => {
  const { values, positionals } = argumentos(USO, { imagem: { type: "boolean", default: false } });
  const ref = positionals[0] ? exigirContainer(positionals[0]) : null;
  const r = values.imagem && ref ? await comRenderizador((rend) => gerarPaineis(ref, rend)) : await gerarPaineis(ref);
  saida.ok("Painéis atualizados (as miniaturas vêm das prévias; rode npm run previa para atualizá-las).");
  saida.arquivos("arquivos", [...r.arquivos, ...(r.imagem ? [r.imagem] : [])].map((a) => a));
  saida.info(`Abrir: open "${exibir(r.arquivos[r.arquivos.length - 1]!)}"`);
});
