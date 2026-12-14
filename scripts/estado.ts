import { argumentos, dataLocal, exigir, rodar, saida } from "../src/cli";
import { lerRef, textoRef } from "../src/caminhos";
import { ErroStudio } from "../src/erros";
import { mudarEstado, TRANSICOES } from "../src/estados";
import { ESTADOS, lerManifesto, obterPublicacao, ROTULO_ESTADO, type Estado } from "../src/manifesto";
import { verificarPendencias } from "../src/pendencias";

const USO = `npm run estado -- <marca>/<campanha>[/<publicacao>] [${ESTADOS.join("|")}] [--motivo "…"]`;

rodar(async () => {
  const { values, positionals } = argumentos(USO, { motivo: { type: "string" } });
  const ref = lerRef(exigir(positionals[0], USO));
  if (!ref.container) throw new ErroStudio("Informe a campanha.", `Uso: ${USO}`);
  const container = { marca: ref.marca, container: ref.container };
  const manifesto = await lerManifesto(container);

  if (!ref.publicacao) {
    saida.titulo(`${manifesto.nome} (${textoRef(container)}) — ${manifesto.publicacoes.length} publicação(ões)`);
    for (const pub of manifesto.publicacoes) {
      const bloq = (await verificarPendencias(container, manifesto, pub)).filter((p) => p.bloqueante).length;
      saida.info(`${pub.id.padEnd(28)} ${pub.formato.padEnd(10)} ${ROTULO_ESTADO[pub.estado].padEnd(22)} ${bloq ? `${bloq} pendência(s)` : ""}`);
    }
    return;
  }

  const refPub = { ...container, publicacao: ref.publicacao };
  const novo = positionals[1];
  if (!novo) {
    const pub = obterPublicacao(manifesto, ref.publicacao);
    saida.titulo(`${textoRef(refPub)} — ${ROTULO_ESTADO[pub.estado]}`);
    if (pub.bloqueio) saida.info(`Bloqueio: ${pub.bloqueio.motivo}`);
    for (const p of await verificarPendencias(container, manifesto, pub)) saida.info(`${p.bloqueante ? "✖" : "·"} ${p.descricao}`);
    saida.info(`Próximos estados possíveis: ${TRANSICOES[pub.estado].join(", ")}`);
    for (const ev of pub.historico.slice(-5)) saida.info(`${dataLocal(ev.em)}  ${ev.de ?? "—"} → ${ev.para}${ev.motivo ? ` (${ev.motivo})` : ""}`);
    return;
  }
  if (!(ESTADOS as readonly string[]).includes(novo)) throw new ErroStudio(`Estado desconhecido: ${novo}.`, `Uso: ${USO}`);
  const r = await mudarEstado(refPub, novo as Estado, { motivo: values.motivo });
  saida.ok(`${textoRef(refPub)} → ${ROTULO_ESTADO[r.pub.estado]}`);
  if (r.versao) saida.info(`Versão preservada em ${r.versao}`);
  for (const p of r.pendencias.filter((x) => !x.bloqueante)) saida.aviso(p.descricao);
});
