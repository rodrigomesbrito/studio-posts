import { argumentos, exigir, rodar, saida } from "../src/cli";
import { exibir, lerRef, textoRef } from "../src/caminhos";
import { ErroStudio } from "../src/erros";
import { gerarPaineis } from "../src/painel";
import { gerarPrevias } from "../src/producao";
import { comRenderizador } from "../src/render";

const USO = "npm run previa -- <marca>/<campanha>[/<publicacao>]";

rodar(async () => {
  const { positionals } = argumentos(USO, {});
  const ref = lerRef(exigir(positionals[0], USO));
  if (!ref.container) throw new ErroStudio("Informe a campanha (ou avulsos).", `Uso: ${USO}`);
  const container = { marca: ref.marca, container: ref.container };

  let comErro = 0;
  await comRenderizador(async (r) => {
    const resultados = await gerarPrevias(container, ref.publicacao ? [ref.publicacao] : undefined, r);
    for (const res of resultados) {
      const status = res.erros.length ? "✖" : res.avisos.length ? "⚠" : "✔";
      console.log(`${status} ${textoRef(res.ref)} — ${res.arquivos.length} página(s)`);
      for (const e of res.erros) saida.info(`erro: ${e}`);
      for (const a of res.avisos) saida.info(`aviso: ${a}`);
      for (const a of res.arquivos) saida.info(exibir(a));
      if (res.erros.length) comErro++;
    }
    const paineis = await gerarPaineis(container, r);
    saida.titulo("Painel");
    saida.info(exibir(paineis.arquivos[0]!));
    if (paineis.imagem) saida.info(`${exibir(paineis.imagem)} (imagem para revisão rápida)`);
  });
  if (comErro) saida.aviso(`${comErro} publicação(ões) com erro técnico — corrija antes de enviar para aprovação.`);
  return comErro ? 1 : 0;
});
