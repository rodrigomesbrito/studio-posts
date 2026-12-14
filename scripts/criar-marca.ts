import { argumentos, exigir, rodar, saida } from "../src/cli";
import { criarMarca } from "../src/estrutura";

const USO = 'npm run marca:criar -- <id> --nome "Nome da marca" [--idioma pt-PT]';

rodar(async () => {
  const { values, positionals } = argumentos(USO, { nome: { type: "string" }, idioma: { type: "string" } });
  const id = exigir(positionals[0], USO);
  const rel = await criarMarca({ id, nome: values.nome, idioma: values.idioma });
  saida.ok(rel.criados.length ? `Marca "${id}" pronta.` : `Marca "${id}" já existia — nada foi alterado.`);
  saida.arquivos("criados", rel.criados);
  saida.arquivos("mantidos (já existiam)", rel.mantidos);
  saida.info(`Próximo passo: preencher marcas/${id}/identidade.md com a identidade oficial (sem inventar).`);
});
