import { parseArgs, type ParseArgsConfig } from "node:util";
import { exibir } from "./caminhos";
import { ErroStudio, ocultarSegredos } from "./erros";

export const saida = {
  ok: (msg: string) => console.log(`✔ ${msg}`),
  aviso: (msg: string) => console.log(`⚠ ${msg}`),
  erro: (msg: string) => console.error(`✖ ${msg}`),
  info: (msg: string) => console.log(`  ${msg}`),
  titulo: (msg: string) => console.log(`\n${msg}`),
  arquivos: (rotulo: string, arquivos: string[]) => {
    if (!arquivos.length) return;
    console.log(`  ${rotulo}:`);
    for (const a of arquivos) console.log(`    ${exibir(a)}`);
  },
};

/** Executa um comando tratando erros esperados (mensagem + dica) e inesperados (sem vazar segredos). */
export async function rodar(principal: () => Promise<void | number>): Promise<void> {
  try {
    const codigo = await principal();
    if (typeof codigo === "number") process.exitCode = codigo;
  } catch (erro) {
    if (erro instanceof ErroStudio) {
      saida.erro(ocultarSegredos(erro.message));
      if (erro.dica) console.error(`  → ${ocultarSegredos(erro.dica)}`);
    } else {
      saida.erro(`Erro inesperado: ${ocultarSegredos((erro as Error)?.message ?? String(erro))}`);
      if (process.env.STUDIO_DEBUG) console.error(erro);
    }
    process.exitCode = 1;
  }
}

/** parseArgs com mensagens em português e uso mostrado em caso de erro. */
export function argumentos<T extends NonNullable<ParseArgsConfig["options"]>>(uso: string, opcoes: T) {
  try {
    return parseArgs({ args: process.argv.slice(2), options: opcoes, allowPositionals: true, strict: true });
  } catch (erro) {
    throw new ErroStudio((erro as Error).message.replace(/^Unknown option/, "Opção desconhecida"), `Uso: ${uso}`);
  }
}

export function exigir(valor: string | undefined, uso: string): string {
  if (!valor) throw new ErroStudio("Faltou um argumento.", `Uso: ${uso}`);
  return valor;
}

/** Data/hora ISO (UTC) no fuso local, para exibição: 2026-11-03 15:53. */
export function dataLocal(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function lista(valor: string | undefined): string[] | undefined {
  return valor ? valor.split(",").map((s) => s.trim()).filter(Boolean) : undefined;
}

export function numero(valor: string | undefined, rotulo: string): number | undefined {
  if (valor === undefined) return undefined;
  const n = Number(valor);
  if (!Number.isFinite(n)) throw new ErroStudio(`${rotulo} precisa ser um número (recebido "${valor}").`);
  return n;
}
