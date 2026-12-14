import { argumentos, exigir, rodar, saida } from "../src/cli";
import { lerRef, textoRef } from "../src/caminhos";
import { ErroStudio } from "../src/erros";
import { gerarPaineis } from "../src/painel";
import { exportarPublicacoes } from "../src/producao";

const USO = "npm run exportar -- <marca>/<campanha>[/<publicacao>]   (sem publicação: todas as aprovadas)";

rodar(async () => {
  const { positionals } = argumentos(USO, {});
  const ref = lerRef(exigir(positionals[0], USO));
  if (!ref.container) throw new ErroStudio("Informe a campanha (ou avulsos).", `Uso: ${USO}`);
  const container = { marca: ref.marca, container: ref.container };
  const { resultados, ignoradas } = await exportarPublicacoes(container, ref.publicacao ? [ref.publicacao] : undefined);

  if (!resultados.length) {
    saida.aviso("Nenhuma publicação aprovada para exportar.");
    if (ignoradas.length) saida.info(`Fora do estado aprovada: ${ignoradas.join(", ")}`);
    return 1;
  }
  let falhas = 0;
  for (const r of resultados) {
    if (r.erros.length) {
      falhas++;
      saida.erro(`${textoRef(r.ref)} não foi exportada:`);
      for (const e of r.erros) saida.info(`• ${e}`);
      continue;
    }
    saida.ok(`${textoRef(r.ref)} exportada`);
    saida.arquivos("arquivos finais", r.arquivos);
    for (const a of r.avisos) saida.aviso(a);
  }
  await gerarPaineis(container);
  return falhas ? 1 : 0;
});
