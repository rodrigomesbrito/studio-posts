import { argumentos, rodar, saida } from "../src/cli";
import { lerRef } from "../src/caminhos";
import { validar } from "../src/validacao";

const USO = "npm run validar -- [marca[/campanha]]";

rodar(async () => {
  const { positionals } = argumentos(USO, {});
  const filtro = positionals[0] ? lerRef(positionals[0]) : undefined;
  const problemas = await validar(filtro ? { marca: filtro.marca, ...(filtro.container ? { container: filtro.container } : {}) } : undefined);
  const erros = problemas.filter((p) => p.nivel === "erro");
  const avisos = problemas.filter((p) => p.nivel === "aviso");
  let onde = "";
  for (const p of [...erros, ...avisos]) {
    if (p.onde !== onde) console.log(`\n${(onde = p.onde)}`);
    console.log(`  ${p.nivel === "erro" ? "✖" : "⚠"} ${p.mensagem}`);
  }
  console.log("");
  if (erros.length) {
    saida.erro(`${erros.length} erro(s), ${avisos.length} aviso(s).`);
    return 1;
  }
  saida.ok(`Validação sem erros${avisos.length ? ` (${avisos.length} aviso(s))` : ""}.`);
  return 0;
});
