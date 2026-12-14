import { existsSync } from "node:fs";
import path from "node:path";
import OpenAI from "openai";
import type { ImageEditParamsNonStreaming, ImageGenerateParamsNonStreaming, ImagesResponse } from "openai/resources/images";
import { RAIZ_PROJETO } from "../caminhos";
import type { ConfigGeracao } from "../config";
import { ErroStudio, ocultarSegredos } from "../erros";

export interface RespostaImagens {
  resposta: ImagesResponse;
  requestId: string | null;
}

/** O que o fluxo de geração precisa de um cliente — permite testar sem rede. */
export interface ClienteImagens {
  gerar(params: ImageGenerateParamsNonStreaming): Promise<RespostaImagens>;
  editar(params: ImageEditParamsNonStreaming): Promise<RespostaImagens>;
}

function carregarEnv(): void {
  const arquivo = path.join(RAIZ_PROJETO, ".env");
  if (existsSync(arquivo)) process.loadEnvFile(arquivo);
}

/** Cliente real. Os testes definem STUDIO_BLOQUEAR_API=1, e então ele nunca é criado. */
export function criarClienteOpenAI(config: ConfigGeracao): ClienteImagens {
  if (process.env.STUDIO_BLOQUEAR_API === "1") {
    throw new ErroStudio("Chamadas reais à OpenAI estão bloqueadas neste ambiente (STUDIO_BLOQUEAR_API=1).");
  }
  carregarEnv();
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new ErroStudio(
      "OPENAI_API_KEY não está configurada.",
      "Preencha OPENAI_API_KEY no arquivo .env (veja .env.example). A chave nunca deve ir para o código.",
    );
  }
  const cliente = new OpenAI({
    apiKey,
    organization: process.env.OPENAI_ORG_ID || null,
    project: process.env.OPENAI_PROJECT_ID || null,
    // Retentativas são feitas pelo fluxo de geração para que cada tentativa fique registrada.
    maxRetries: 0,
    timeout: config.api.timeoutSegundos * 1000,
  });
  return {
    async gerar(params) {
      const { data, request_id } = await cliente.images.generate(params).withResponse();
      return { resposta: data, requestId: request_id };
    },
    async editar(params) {
      const { data, request_id } = await cliente.images.edit(params).withResponse();
      return { resposta: data, requestId: request_id };
    },
  };
}

export interface FalhaClassificada {
  tipo: "autenticacao" | "permissao" | "cota" | "limite" | "moderacao" | "parametros" | "modelo" | "servidor" | "timeout" | "conexao" | "desconhecido";
  status: number | null;
  codigo: string | null;
  mensagem: string;
  /** Vale tentar de novo automaticamente? Nunca quando a geração pode ter sido cobrada. */
  repetir: boolean;
  dica: string;
}

/** Traduz erros do SDK (ou equivalentes com status/code) em algo acionável. */
export function classificarFalha(erro: unknown): FalhaClassificada {
  const e = erro as { status?: unknown; code?: unknown; message?: unknown; constructor?: { name?: string } };
  const nome = e?.constructor?.name ?? "";
  const status = typeof e?.status === "number" ? e.status : null;
  const codigo = typeof e?.code === "string" ? e.code : null;
  const mensagem = ocultarSegredos(String(e?.message ?? erro)).slice(0, 500);
  const base = { status, codigo, mensagem };

  if (nome === "APIConnectionTimeoutError" || (status === null && /timed? ?out/i.test(mensagem))) {
    return { ...base, tipo: "timeout", repetir: false, dica: "Sem resposta no prazo. A geração pode ter sido processada e cobrada: confira https://platform.openai.com/usage antes de repetir." };
  }
  if (nome === "APIConnectionError" || (status === null && /fetch failed|ECONN|ENOTFOUND|network/i.test(mensagem))) {
    return { ...base, tipo: "conexao", repetir: true, dica: "Falha de conexão. Verifique a internet e tente de novo." };
  }
  switch (status) {
    case 401:
      return { ...base, tipo: "autenticacao", repetir: false, dica: "Chave inválida ou revogada. Gere outra em https://platform.openai.com/api-keys e atualize o .env." };
    case 403:
      return { ...base, tipo: "permissao", repetir: false, dica: "Acesso negado ao modelo. Os modelos GPT Image podem exigir a verificação da organização: https://help.openai.com/en/articles/10910291-api-organization-verification" };
    case 404:
      return { ...base, tipo: "modelo", repetir: false, dica: "Modelo ou endpoint indisponível para a sua conta. Confira o nome em config/geracao.json." };
    case 429:
      return codigo === "insufficient_quota"
        ? { ...base, tipo: "cota", repetir: false, dica: "Sem créditos ou limite de gasto atingido na OpenAI. Confira https://platform.openai.com/settings/organization/billing" }
        : { ...base, tipo: "limite", repetir: true, dica: "Limite de requisições por minuto. Aguarde e tente de novo." };
    case 400:
      return /moderation|safety|content_policy/i.test(`${codigo} ${mensagem}`)
        ? { ...base, tipo: "moderacao", repetir: false, dica: "O pedido foi bloqueado pela moderação. Reescreva o prompt ou troque a referência." }
        : { ...base, tipo: "parametros", repetir: false, dica: "Parâmetro recusado pela API (tamanho, qualidade, formato ou arquivo). Veja a mensagem acima." };
    default:
      if (status !== null && status >= 500) {
        return { ...base, tipo: "servidor", repetir: true, dica: "Instabilidade na OpenAI. Tente de novo em alguns minutos." };
      }
      return { ...base, tipo: "desconhecido", repetir: false, dica: "Erro inesperado. Veja a mensagem e o registro em logs/geracoes.jsonl." };
  }
}
