import { argumentos, exigir, rodar, saida } from "../src/cli";
import { exibir, exigirContainer } from "../src/caminhos";
import { gerarVitrine } from "../src/vitrine";

const USO = "npm run vitrine -- <marca>/<campanha> [--destino pasta]";

rodar(async () => {
  const { values, positionals } = argumentos(USO, { destino: { type: "string" } });
  const ref = exigirContainer(exigir(positionals[0], USO));
  const r = await gerarVitrine(ref, values.destino);
  saida.ok(`Vitrine gerada: ${r.publicacoes} publicações, ${r.imagens} imagens (das prévias atuais).`);
  if (r.semPrevia.length) saida.aviso(`Sem prévia (ficaram de fora): ${r.semPrevia.join(", ")} — rode npm run previa.`);
  saida.info(`Pasta: ${exibir(r.destino)}`);
  saida.info(`Ver localmente: open "${exibir(r.destino)}/index.html"`);
  saida.info(`Publicar (após ok): npx vercel deploy "${exibir(r.destino)}"`);
});
