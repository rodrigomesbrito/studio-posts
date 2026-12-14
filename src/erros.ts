/** Erro esperado do Studio Posts: mensagem clara para o usuário e, quando possível, uma dica de correção. */
export class ErroStudio extends Error {
  constructor(
    mensagem: string,
    readonly dica?: string,
  ) {
    super(mensagem);
    this.name = "ErroStudio";
  }
}

/** Remove qualquer coisa com cara de chave de API antes de exibir ou registrar uma mensagem. */
export function ocultarSegredos(texto: string): string {
  let limpo = texto.replace(/sk-[A-Za-z0-9_\-]{8,}/g, "sk-***");
  const chave = process.env.OPENAI_API_KEY;
  if (chave && chave.length >= 8) limpo = limpo.split(chave).join("***");
  return limpo;
}
