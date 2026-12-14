import { argumentos, exigir, rodar, saida } from "../src/cli";
import { exibir, textoRef } from "../src/caminhos";
import { aprovarImagem } from "../src/imagens/aprovacao";
import { TIPOS_ASSET, type Asset } from "../src/manifesto";

const USO =
  `npm run imagem:aprovar -- <arquivo> --nome <id-do-asset> [--tipo ${TIPOS_ASSET.join("|")}] ` +
  '[--origem "de onde veio e autorização"] [--nao-publicavel] [--notas "…"]';

rodar(async () => {
  const { values, positionals } = argumentos(USO, {
    nome: { type: "string" },
    tipo: { type: "string" },
    origem: { type: "string" },
    "nao-publicavel": { type: "boolean", default: false },
    notas: { type: "string" },
  });
  const r = await aprovarImagem({
    arquivo: exigir(positionals[0], USO),
    nome: exigir(values.nome, USO),
    tipo: values.tipo as Asset["tipo"] | undefined,
    origem: values.origem,
    publicavel: values["nao-publicavel"] ? false : undefined,
    notas: values.notas,
  });
  saida.ok(`Asset "${r.asset.id}" aprovado em ${textoRef(r.ref)} (${r.asset.publicavel ? "publicável" : "só referência interna"}).`);
  saida.info(`Arquivo: ${exibir(r.destino)}`);
  saida.info(`Origem: ${r.asset.origem}`);
  saida.info(`No layout: /${exibir(r.destino).split("\\").join("/")}`);
});
