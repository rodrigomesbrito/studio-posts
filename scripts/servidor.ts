import path from "node:path";
import { argumentos, numero, rodar, saida } from "../src/cli";
import { dirContainer, textoRef, urlLocal } from "../src/caminhos";
import { todosOsContainers } from "../src/imagens/registro";
import { dirPublicacao, lerManifesto, ROTULO_ESTADO } from "../src/manifesto";
import { iniciarServidor } from "../src/servidor";

const USO = "npm run servidor -- [--porta 4173]";

async function indice(): Promise<string> {
  const blocos: string[] = [];
  for (const ref of await todosOsContainers()) {
    const m = await lerManifesto(ref);
    const itens = m.publicacoes
      .map((p) => `<li><a href="${urlLocal(path.join(dirPublicacao(ref, p), "layout", "index.html"))}">${p.id}</a> <small>${p.formato} · ${ROTULO_ESTADO[p.estado]}</small></li>`)
      .join("");
    blocos.push(`<h2>${textoRef(ref)} — ${m.nome} <small><a href="${urlLocal(path.join(dirContainer(ref), "previews", "painel.html"))}">painel</a></small></h2><ul>${itens}</ul>`);
  }
  return `<!doctype html><meta charset="utf-8"><title>Studio Posts</title><style>body{font:15px/1.5 ui-sans-serif,system-ui;margin:40px;background:#a4a4a1;color:#121212}small{color:#3a3a38}a{color:inherit}</style><h1>Studio Posts — layouts</h1><p><a href="/painel.html">Painel geral</a></p>${blocos.join("")}`;
}

rodar(async () => {
  const { values } = argumentos(USO, { porta: { type: "string" } });
  const servidor = await iniciarServidor(numero(values.porta, "--porta") ?? 4173, indice);
  saida.ok(`Servidor local em ${servidor.url} (só nesta máquina). Ctrl+C para encerrar.`);
  saida.info("Abra um layout, edite index.html/style.css e recarregue a página para ver a mudança.");
  await new Promise(() => {});
});
