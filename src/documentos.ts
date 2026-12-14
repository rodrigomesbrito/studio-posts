/** Modelos dos documentos Markdown/CSS criados pelos comandos. Informação não fornecida fica [PENDENTE]. */

export function identidadeMd(nome: string, idioma: string): string {
  return `# Identidade — ${nome}

> Identidade permanente da marca. Tudo o que não foi fornecido oficialmente fica **[PENDENTE]** — não inventar.
> Os tokens aplicáveis por código (cores, fontes, espaçamentos) ficam em \`marca.css\`.

## Marca
- Nome oficial: ${nome}
- Descrição curta: [PENDENTE]
- Site e redes: [PENDENTE]
- Idioma do conteúdo: ${idioma}

## Posicionamento e personalidade
[PENDENTE]

## Tom de voz
- Como fala: [PENDENTE]
- Como não fala: [PENDENTE]
- Forma de tratamento: [PENDENTE]
- Termos preferidos / proibidos: [PENDENTE]

## Paleta oficial
| Papel | Nome | HEX | Uso |
|---|---|---|---|
| Principal | [PENDENTE] | | |

## Tipografia
| Papel | Fonte | Licença e arquivo | Uso |
|---|---|---|---|
| Títulos | [PENDENTE] | | |
| Texto | [PENDENTE] | | |

## Logotipos
- Versões e arquivos (\`assets/logos/\`): [PENDENTE]
- Área de proteção e tamanho mínimo: [PENDENTE]
- Usos proibidos: [PENDENTE]

## Elementos gráficos
[PENDENTE]

## Estilo fotográfico
[PENDENTE]

## Regras de utilização
[PENDENTE]

## Restrições visuais
[PENDENTE]

## Referências da marca
Arquivos em \`referencias/\`. Registre o que cada uma representa e se é apenas inspiração.

| Arquivo | Representa | Uso |
|---|---|---|
`;
}

export function marcaCss(nome: string): string {
  return `/* Tokens da marca ${nome}.
   Sobrescrevem os padrões de templates/base/base.css e valem para todas as peças da marca.
   Estado: PROVISÓRIO — identidade oficial pendente (ver identidade.md).
   Enquanto as linhas abaixo estiverem comentadas, as peças usam os padrões neutros da base. */

/* Fontes da marca: coloque os arquivos licenciados em assets/fontes/ e declare aqui.
@font-face {
  font-family: "Fonte da Marca";
  src: url("assets/fontes/arquivo.woff2") format("woff2");
  font-weight: 100 900;
  font-display: block;
}
*/

:root {
  /* --cor-fundo: ;      fundo predominante */
  /* --cor-tinta: ;      texto principal */
  /* --cor-destaque: ;   acento / chamada */
  /* --cor-apoio: ;      cor secundária */
  /* --cor-suave: ;      superfícies e divisores */
  /* --fonte-titulo: ; */
  /* --fonte-texto: ; */
}
`;
}

export function campanhaMd(nome: string, fases: string[]): string {
  const linhasFases = fases.length
    ? fases.map((f) => `| ${f} | [PENDENTE] | [PENDENTE] | |`).join("\n")
    : "| [PENDENTE] | | | |";
  return `# Campanha — ${nome}

> Documento central da campanha. Herda a identidade de \`../../identidade.md\`.
> Tokens visuais da campanha ficam em \`campanha.css\`; dados comerciais só em \`dados-aprovados.md\`.
> Direção criativa: **[PENDENTE: proposta → aprovação do usuário]**

## Objetivo
[PENDENTE]

## Público-alvo
[PENDENTE]

## Mensagem central
[PENDENTE]

## Conceito criativo
[PENDENTE]

## Fases de comunicação
| Fase | Objetivo | Período | Publicações |
|---|---|---|---|
${linhasFases}

## Direção de arte
### Famílias de layout
### Paleta da campanha
### Hierarquia tipográfica
### Fotografia e imagens
### Tratamentos visuais
### Elementos recorrentes
### Adaptações por formato

## Referências utilizadas
| Arquivo | Representa | Uso (inspiração / autorizado para publicação) |
|---|---|---|

## Variações visuais permitidas

## Regras de consistência

## Elementos obrigatórios

## Restrições

## Decisões aprovadas
| Data | Decisão | Aprovada por |
|---|---|---|
`;
}

export function campanhaCss(nome: string): string {
  return `/* Linguagem visual da campanha ${nome}.
   Herda marca.css. Preencha depois que a direção de arte for aprovada:
   paleta da campanha, escala tipográfica e elementos recorrentes compartilhados pelas peças. */

:root {
}
`;
}

export function planoEditorialMd(nome: string, origem: string | null): string {
  return `# Plano editorial — ${nome}

> Origem: ${origem ?? "[PENDENTE: planejamento ainda não recebido]"}
> O planejamento original fica preservado em \`plano-original/\` e nunca é editado.
> Este arquivo é a versão de trabalho. Mudança em texto, data ou informação aprovada só com registro em "Alterações em relação ao original".

## Publicações
| Id | Data | Canal | Formato | Fase | Objetivo | Dados necessários |
|---|---|---|---|---|---|---|

## Inconsistências e pendências encontradas

## Alterações em relação ao original
| Data | O quê | Motivo | Aprovado por |
|---|---|---|---|
`;
}

export function dadosAprovadosMd(nome: string): string {
  return `# Dados aprovados — ${nome}

> Única fonte de informações comerciais e institucionais verificadas: preços, descontos, prazos,
> condições, homologações e características de produtos e serviços.
> - Nunca inventar. Sem fonte, o estado é \`pendente\`.
> - Estados: \`verificado\` ou \`pendente\`.
> - As peças declaram as chaves que usam em \`manifesto.json\` → \`dependencias.dados\`.
>   Peça com dado pendente não avança para aprovação.

| Chave | Informação | Valor | Estado | Fonte |
|---|---|---|---|---|
`;
}

export interface DadosBriefing {
  ref: string;
  id: string;
  formatoNome: string;
  largura: number;
  altura: number;
  paginas: number;
  multiplasPaginas: boolean;
  ehStory: boolean;
  familia: string;
  fase: string | null;
  data: string | null;
  dados: string[];
  baseadaEm?: string;
}

export function briefingMd(d: DadosBriefing): string {
  const paginas = d.multiplasPaginas ? `, ${d.paginas} ${d.paginas === 1 ? "página" : "páginas"}` : "";
  const texto = d.multiplasPaginas
    ? Array.from({ length: d.paginas }, (_, i) => `### ${d.ehStory ? "Story" : "Slide"} ${i + 1}\n[PENDENTE]`).join("\n\n")
    : "[PENDENTE]";
  return `# ${d.id} — Briefing

> Fonte principal da copy aprovada desta publicação: o texto da arte, a legenda e o CTA saem daqui.
> Marcadores [PENDENTE] em "Texto da arte", "Legenda" ou "CTA" impedem o envio para aprovação.

## Identificação
- Referência: ${d.ref}
- Formato: ${d.formatoNome} (${d.largura} × ${d.altura} px${paginas})
- Família de layout: ${d.familia}
- Fase: ${d.fase ?? "[PENDENTE]"}
- Data prevista: ${d.data ?? "[PENDENTE]"}${d.baseadaEm ? `\n- Baseada em: ${d.baseadaEm}` : ""}

## Objetivo
[PENDENTE]

## Público
[PENDENTE]

## Texto da arte
<!-- Texto exato que aparece na peça. Em carrosséis e sequências de Stories, um bloco por página. -->
${texto}

## Legenda
[PENDENTE]

## CTA
[PENDENTE]

## Direção visual
[PENDENTE]

## Referências
<!-- Arquivos da campanha ou da marca e o que cada um representa (composição, tipografia, luz, cor…). -->

## Imagens necessárias
<!-- Ordem de preferência: asset aprovado → adaptar existente → resolver com CSS/tipografia → original autorizada → gerar nova. -->

## Dependências
- Dados (chaves de dados-aprovados.md): ${d.dados.length ? d.dados.join(", ") : "nenhum"}
- Publicações: nenhuma

## Critérios de aceite
- [ ] Texto da arte idêntico ao aprovado neste briefing
- [ ] Nenhum dado comercial pendente
- [ ] Uma leitura principal clara, uma secundária e CTA identificável
- [ ] Legível em miniatura no feed
- [ ] Coerente com a direção de arte aprovada
${d.ehStory ? "- [ ] Textos e CTA dentro da área segura do Story\n" : ""}`;
}

export function paginaLayout(opcoes: {
  idioma: string;
  titulo: string;
  formato: string;
  familia: string;
  folhas: string[];
  slides: string;
}): string {
  const links = opcoes.folhas.map((href) => `  <link rel="stylesheet" href="${href}">`).join("\n");
  return `<!doctype html>
<html lang="${opcoes.idioma}">
<head>
  <meta charset="utf-8">
  <title>${opcoes.titulo}</title>
${links}
</head>
<body data-formato="${opcoes.formato}" data-familia="${opcoes.familia}">
${opcoes.slides}
</body>
</html>
`;
}
