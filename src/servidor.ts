import { promises as fs } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { DIR_TEMPLATES, raizConteudo, RAIZ_PROJETO } from "./caminhos";
import { cssDosFormatos } from "./config";

const TIPOS: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
};

export interface ServidorLocal {
  url: string;
  fechar(): Promise<void>;
}

/**
 * Servidor estático local (só 127.0.0.1) usado pelas prévias e pela exportação.
 * /templates/… vem do projeto; /_studio/formatos.css é gerado da configuração; o resto vem da pasta de conteúdo.
 */
export async function iniciarServidor(porta = 0, indice?: () => Promise<string>): Promise<ServidorLocal> {
  const servidor = http.createServer(async (req, res) => {
    try {
      const caminhoUrl = decodeURIComponent(new URL(req.url ?? "/", "http://local").pathname);
      if (caminhoUrl === "/_studio/formatos.css") {
        return responder(res, 200, TIPOS[".css"]!, await cssDosFormatos());
      }
      if (caminhoUrl === "/" && indice) {
        return responder(res, 200, TIPOS[".html"]!, await indice());
      }
      // Só templates/, marcas/ e o painel geral: nunca .env, config ou código.
      const deTemplates = caminhoUrl.startsWith("/templates/");
      const base = deTemplates ? RAIZ_PROJETO : raizConteudo();
      const arquivo = path.join(base, path.normalize(caminhoUrl));
      const pastas = deTemplates ? [DIR_TEMPLATES] : [path.join(raizConteudo(), "marcas")];
      const permitido =
        arquivo === path.join(raizConteudo(), "painel.html") || pastas.some((p) => arquivo.startsWith(p + path.sep));
      if (!permitido || /[\\/]\./.test(path.relative(base, arquivo))) {
        return responder(res, 403, "text/plain; charset=utf-8", "Fora da pasta permitida");
      }
      const conteudo = await fs.readFile(arquivo);
      responder(res, 200, TIPOS[path.extname(arquivo).toLowerCase()] ?? "application/octet-stream", conteudo);
    } catch {
      responder(res, 404, "text/plain; charset=utf-8", "Não encontrado");
    }
  });
  await new Promise<void>((ok, falha) => {
    servidor.once("error", falha);
    servidor.listen(porta, "127.0.0.1", () => ok());
  });
  const { port } = servidor.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    fechar: () => new Promise<void>((ok) => servidor.close(() => ok())),
  };
}

function responder(res: http.ServerResponse, status: number, tipo: string, corpo: string | Buffer): void {
  res.writeHead(status, { "Content-Type": tipo, "Cache-Control": "no-store" });
  res.end(corpo);
}
