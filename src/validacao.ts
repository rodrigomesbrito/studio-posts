import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { existe, lerJson, lerTexto, listarPastas, sha256Arquivo } from "./arquivos";
import { DIR_TEMPLATES, dirContainer, dirMarca, dirMarcas, exibir, textoRef, type RefContainer } from "./caminhos";
import { configExportacao, configGeracao, obterFormato } from "./config";
import { ErroStudio } from "./erros";
import { MarcaJson } from "./estrutura";
import { caminhoRegistro, todosOsContainers } from "./imagens/registro";
import { contarSlides, dependenciasDoLayout, hashDoLayout } from "./layout";
import { dirPublicacao, lerManifesto, type Manifesto } from "./manifesto";
import { lerDadosAprovados, verificarPendencias } from "./pendencias";

export interface Problema {
  nivel: "erro" | "aviso";
  onde: string;
  mensagem: string;
}

const AVANCADOS = new Set(["aguardando-aprovacao", "aprovada", "exportada"]);

async function validarConfig(problemas: Problema[]): Promise<void> {
  for (const [rotulo, carregar] of [
    ["config/geracao.json", configGeracao],
    ["config/exportacao.json", configExportacao],
  ] as const) {
    try {
      await carregar();
    } catch (erro) {
      problemas.push({ nivel: "erro", onde: rotulo, mensagem: (erro as Error).message });
    }
  }
}

async function validarTemplates(problemas: Problema[]): Promise<void> {
  for (const familia of await listarPastas(DIR_TEMPLATES)) {
    const onde = `templates/${familia}`;
    if (familia === "base") {
      if (!(await existe(path.join(DIR_TEMPLATES, "base", "base.css")))) problemas.push({ nivel: "erro", onde, mensagem: "base.css não existe" });
      continue;
    }
    const slides = path.join(DIR_TEMPLATES, familia, "slides.html");
    if (!(await existe(slides))) problemas.push({ nivel: "erro", onde, mensagem: "slides.html não existe" });
    else if (!/<!--\s*slide:unico\s*-->/.test(await lerTexto(slides))) problemas.push({ nivel: "erro", onde, mensagem: "slides.html sem bloco <!-- slide:unico -->" });
    if (!(await existe(path.join(DIR_TEMPLATES, familia, "style.css")))) problemas.push({ nivel: "erro", onde, mensagem: "style.css não existe" });
  }
}

async function validarMarca(marca: string, problemas: Problema[]): Promise<void> {
  const dir = dirMarca(marca);
  const onde = `marcas/${marca}`;
  try {
    const json = await lerJson(path.join(dir, "marca.json"), MarcaJson);
    if (json.id !== marca) problemas.push({ nivel: "erro", onde, mensagem: `marca.json tem id "${json.id}", mas a pasta é "${marca}"` });
  } catch (erro) {
    problemas.push({ nivel: "erro", onde, mensagem: (erro as Error).message });
  }
  for (const arquivo of ["identidade.md", "marca.css"]) {
    if (!(await existe(path.join(dir, arquivo)))) problemas.push({ nivel: "erro", onde, mensagem: `${arquivo} não existe` });
  }
  if (await existe(path.join(dir, "identidade.md"))) {
    const pendentes = (await lerTexto(path.join(dir, "identidade.md"))).match(/\[PENDENTE[^\]]*\]/g)?.length ?? 0;
    if (pendentes) problemas.push({ nivel: "aviso", onde, mensagem: `identidade.md com ${pendentes} item(ns) [PENDENTE] — não inventar; aguardar a identidade oficial` });
  }
}

async function validarContainer(ref: RefContainer, problemas: Problema[]): Promise<void> {
  const ondeContainer = textoRef(ref);
  let manifesto: Manifesto;
  try {
    manifesto = await lerManifesto(ref);
  } catch (erro) {
    problemas.push({ nivel: "erro", onde: ondeContainer, mensagem: (erro as Error).message });
    return;
  }
  if (manifesto.marca !== ref.marca || manifesto.id !== ref.container) {
    problemas.push({ nivel: "erro", onde: ondeContainer, mensagem: `manifesto.json identifica ${manifesto.marca}/${manifesto.id}` });
  }
  const dir = dirContainer(ref);
  for (const [nome, arquivo] of Object.entries(manifesto.documentos)) {
    if (!(await existe(path.join(dir, arquivo)))) problemas.push({ nivel: "erro", onde: ondeContainer, mensagem: `documento "${nome}" ausente: ${arquivo}` });
  }

  // Assets aprovados: existem e não foram alterados depois da aprovação.
  const naoPublicaveis = new Set<string>();
  for (const asset of manifesto.assets) {
    const arquivo = path.join(dir, asset.arquivo);
    if (!asset.publicavel) naoPublicaveis.add(arquivo);
    if (!(await existe(arquivo))) {
      problemas.push({ nivel: "erro", onde: ondeContainer, mensagem: `asset "${asset.id}" sumiu: ${asset.arquivo}` });
    } else if ((await sha256Arquivo(arquivo)) !== asset.sha256) {
      problemas.push({ nivel: "erro", onde: ondeContainer, mensagem: `asset aprovado "${asset.id}" foi modificado depois da aprovação (${asset.arquivo})` });
    }
  }

  const dados = await lerDadosAprovados(ref);
  for (const pub of manifesto.publicacoes) {
    const onde = `${ondeContainer}/${pub.id}`;
    const p = (nivel: Problema["nivel"], mensagem: string) => problemas.push({ nivel, onde, mensagem });
    const dirPub = dirPublicacao(ref, pub);
    if (!(await existe(dirPub))) {
      p("erro", `pasta não existe: ${pub.caminho}`);
      continue;
    }
    let formato;
    try {
      formato = await obterFormato(pub.formato);
    } catch (erro) {
      p("erro", (erro as ErroStudio).message);
      continue;
    }
    if (!(await existe(path.join(dirPub, "briefing.md")))) p("erro", "briefing.md não existe");
    for (const chave of pub.dependencias.dados) {
      if (!dados.some((d) => d.chave === chave)) p("erro", `dado "${chave}" não existe em dados-aprovados.md`);
    }

    const indice = path.join(dirPub, "layout", "index.html");
    if (!(await existe(indice))) {
      p("erro", "layout/index.html não existe");
    } else {
      const html = await lerTexto(indice);
      const deps = await dependenciasDoLayout(indice);
      for (const a of deps.ausentes) p("erro", `arquivo referenciado não existe: ${a.referencia} (em ${exibir(a.em)})`);
      for (const e of deps.externas) p("aviso", `recurso externo: ${e} — prefira arquivos locais (a exportação precisa funcionar offline)`);
      const avancado = AVANCADOS.has(pub.estado);
      for (const local of deps.locais) {
        if (local.includes(".simulacao.")) p(avancado ? "erro" : "aviso", `usa imagem de simulação: ${exibir(local)}`);
        if (naoPublicaveis.has(local)) p(avancado ? "erro" : "aviso", `usa asset marcado como não publicável: ${exibir(local)}`);
        if (local.split(path.sep).includes("referencias")) p(avancado ? "erro" : "aviso", `usa um arquivo de referencias/ (inspiração, não autorizado para publicação): ${exibir(local)}`);
      }
      const slides = contarSlides(html);
      if (slides < formato.paginas.minimo || slides > formato.paginas.maximo) {
        p("erro", `${slides} página(s) <section class="slide">; ${formato.nome} aceita ${formato.paginas.minimo}–${formato.paginas.maximo}`);
      }
      const dataFormato = html.match(/<body[^>]*data-formato="([^"]+)"/)?.[1];
      if (dataFormato !== pub.formato) p("erro", `<body data-formato="${dataFormato ?? ""}"> diferente do formato "${pub.formato}"`);

      if (pub.estado === "aprovada" && pub.revisao.aprovada && pub.revisao.aprovada.hash !== (await hashDoLayout(dirPub, pub))) {
        p("aviso", "o layout mudou depois da aprovação — a exportação será recusada até nova aprovação");
      }
    }

    if (AVANCADOS.has(pub.estado)) {
      for (const pend of (await verificarPendencias(ref, manifesto, pub)).filter((x) => x.bloqueante)) {
        p("erro", `está "${pub.estado}" com pendência: ${pend.descricao}`);
      }
    }
    if (pub.estado === "bloqueada" && !pub.bloqueio) p("erro", "bloqueada sem motivo registrado");
    if (pub.estado === "aprovada" && !pub.revisao.aprovada) p("erro", "aprovada sem registro de aprovação");

    if (pub.estado === "exportada") {
      const arquivos = pub.revisao.exportada?.arquivos ?? [];
      if (!arquivos.length) p("erro", "exportada sem arquivos registrados");
      for (const arq of arquivos) {
        const absoluto = path.join(dirPub, arq);
        if (!(await existe(absoluto))) {
          p("erro", `arquivo final ausente: ${arq}`);
        } else if (arq.endsWith(".png")) {
          const meta = await sharp(absoluto).metadata();
          if (meta.width !== formato.largura || meta.height !== formato.altura) {
            p("erro", `${arq} tem ${meta.width}×${meta.height}; esperado ${formato.largura}×${formato.altura}`);
          }
        }
      }
    }
  }

  // Pastas de peças que não constam no manifesto
  const conhecidas = new Set(manifesto.publicacoes.map((pub) => path.join(dir, pub.caminho)));
  for (const pasta of await listarPastas(path.join(dir, "pecas"))) {
    for (const sub of await listarPastas(path.join(dir, "pecas", pasta))) {
      const caminho = path.join(dir, "pecas", pasta, sub);
      if (!conhecidas.has(caminho)) problemas.push({ nivel: "aviso", onde: ondeContainer, mensagem: `pasta fora do manifesto: ${exibir(caminho)}` });
    }
  }

  const log = caminhoRegistro(ref);
  if (await existe(log)) {
    const linhas = (await fs.readFile(log, "utf8")).split("\n").filter((l) => l.trim());
    const invalidas = linhas.filter((l) => {
      try {
        JSON.parse(l);
        return false;
      } catch {
        return true;
      }
    }).length;
    if (invalidas) problemas.push({ nivel: "aviso", onde: ondeContainer, mensagem: `logs/geracoes.jsonl tem ${invalidas} linha(s) inválida(s)` });
  }
}

/** Valida configuração, templates, marcas e containers. Com filtro, só a marca/container indicados. */
export async function validar(filtro?: { marca: string; container?: string }): Promise<Problema[]> {
  const problemas: Problema[] = [];
  await validarConfig(problemas);
  if (!filtro) await validarTemplates(problemas);
  const marcas = filtro ? [filtro.marca] : await listarPastas(dirMarcas());
  for (const marca of marcas) {
    if (!(await existe(dirMarca(marca)))) {
      problemas.push({ nivel: "erro", onde: `marcas/${marca}`, mensagem: "marca não existe" });
      continue;
    }
    await validarMarca(marca, problemas);
  }
  const containers = (await todosOsContainers()).filter(
    (c) => !filtro || (c.marca === filtro.marca && (!filtro.container || c.container === filtro.container)),
  );
  if (filtro?.container && !containers.length) problemas.push({ nivel: "erro", onde: textoRef(filtro as RefContainer), mensagem: "não encontrado" });
  for (const ref of containers) await validarContainer(ref, problemas);
  return problemas;
}
