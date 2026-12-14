# Studio Posts

Estúdio local para produzir posts de redes sociais com acabamento profissional, operado por conversa com o Claude Code no VS Code.

- **Claude Code** planeja, escreve, dirige a arte, monta os layouts em HTML/CSS e revisa.
- **OpenAI (Images API)** gera ou edita imagens, só quando for necessário e com a sua autorização.
- **Playwright** renderiza e exporta os PNGs nas dimensões exatas.
- Sem banco de dados, servidor na nuvem ou painel administrativo. Tudo fica em arquivos Markdown, JSON, HTML e CSS nesta pasta.

## Como se usa

Você conversa e o Claude executa:

> "Crie a campanha Black Friday 2026 da Conclusão com este planejamento."
> "Prepare a direção de arte e duas peças-piloto."
> "Transforme o post 03 em Story."
> "Revise visualmente as peças da campanha."
> "Exporte os posts aprovados."

Os comandos abaixo são o que o Claude roda por trás. Você também pode usá-los diretamente.

## Instalação

Requisitos: Node.js 22.12 ou mais recente (testado no 24.21) e npm.

```bash
npm install
npx playwright install chromium   # só se o Chromium do Playwright ainda não estiver instalado
npm run verify                    # typecheck + validação + testes (sem chamadas pagas)
```

> O Playwright está fixado na **1.61.1**: as versões mais novas não suportam mais o macOS 13 deste computador. Ao atualizar o sistema, dá para atualizar o Playwright.

## Configurar a OpenAI (geração de imagens)

1. Crie uma chave em https://platform.openai.com/api-keys. Uma chave de projeto dedicada ao Studio Posts é o ideal.
2. Configure um limite de gasto no painel da OpenAI (https://platform.openai.com/settings/organization/limits). Ele é a proteção definitiva; o controle local só complementa.
3. Cole a chave no arquivo `.env`, que já existe e está fora do Git:
   ```
   OPENAI_API_KEY=sk-...
   ```
4. Os modelos GPT Image podem exigir a [verificação da organização](https://help.openai.com/en/articles/10910291-api-organization-verification).

Sem `--executar`, nenhum comando chama a API. A primeira chamada real e qualquer lote grande só acontecem depois de você autorizar na conversa.

### Modelos e custos

Configurados em `config/geracao.json` a partir da documentação oficial, consultada em 03/11/2026:

| Perfil | Modelo | Qualidade | Uso |
|---|---|---|---|
| `exploracao` (padrão) | `gpt-image-2.5-flare` | low | testar caminhos visuais |
| `refinamento` | `gpt-image-2.5-flare` | medium | detalhar o caminho escolhido |
| `producao` | `gpt-image-2.5-sunburst` | high | imagem final |

- A OpenAI cobra por tokens (US$ 30 por 1 milhão de tokens de saída de imagem nos dois modelos 2.5) e **não publica preço por imagem** para a versão 2.5. Por isso:
  - antes da primeira geração real, o orçamento local usa **reservas conservadoras** (low US$ 0,05 · medium 0,15 · high 0,40 por imagem). São suposições, não preços;
  - depois de cada geração real, o custo é **calculado** pelos tokens que a API informa × tabela de preços. As estimativas seguintes passam a usar a média desse histórico;
  - nenhum desses valores é a fatura. Saldo, validade dos créditos e cobrança real: https://platform.openai.com/usage.
- Limites locais: orçamento por campanha (`manifesto.json` → `orcamento.limiteUSD`, padrão US$ 20), orçamento global (US$ 100) e no máximo 4 imagens por execução (acima disso, exige `--lote-autorizado`).
- Avisos da OpenAI: `gpt-image-1` foi desligado em 23/10/2026. `gpt-image-1.5`, `gpt-image-1-mini` e `chatgpt-image-latest` desligam em 01/12/2026. O endpoint de variações foi descontinuado; aqui, variações são edições com prompt.

## Primeira campanha, passo a passo

```bash
# 1. Marca (já criada para a Conclusão)
npm run marca:criar -- conclusao --nome "Conclusão — Estudos e Formação" --idioma pt-PT

# 2. Campanha, importando o planejamento (o original fica preservado em plano-original/)
npm run campanha:criar -- conclusao/black-friday-2026 --nome "Black Friday 2026" \
  --fases interesse,confianca,lancamento,conversao --orcamento 20 --plano ~/Downloads/plano-bf.xlsx

# 3. Publicações (o Claude cria a partir da análise do plano)
npm run peca:criar -- conclusao/black-friday-2026 --slug teaser --formato feed --familia teaser --fase interesse --data 2026-11-20
npm run peca:criar -- conclusao/black-friday-2026 --slug guia-tsst --formato carrossel --paginas 7 --familia informativo --fase confianca
npm run peca:criar -- conclusao/black-friday-2026 --slug oferta --formato story --familia promocional --fase conversao --dados desconto-black-friday,periodo-promocao
npm run peca:criar -- conclusao/black-friday-2026 --slug teaser-story --formato story --base conclusao/black-friday-2026/01-teaser

# 4. Prévia e painel (sem custo)
npm run previa -- conclusao/black-friday-2026
open marcas/conclusao/campanhas/black-friday-2026/previews/painel.html

# 5. Imagem (simulação → autorização → real → escolha)
npm run imagem:gerar -- marcas/conclusao/campanhas/black-friday-2026/pecas/feed/01-teaser/prompts/fundo.json
npm run imagem:gerar -- marcas/conclusao/campanhas/black-friday-2026/pecas/feed/01-teaser/prompts/fundo.json --executar
npm run imagem:aprovar -- marcas/conclusao/.../imagens/fundo-20261120-101500-1.png --nome fundo-teaser

# 6. Aprovação e exportação
npm run estado -- conclusao/black-friday-2026/01-teaser aguardando-aprovacao
npm run estado -- conclusao/black-friday-2026/01-teaser aprovada        # quando você aprovar
npm run exportar -- conclusao/black-friday-2026                          # todas as aprovadas
```

Para ver o funcionamento completo, a marca fictícia **`demo`** tem uma campanha exportada de exemplo, com post, citação, carrossel de 5 slides, Story e uma peça bloqueada por preço pendente:
`marcas/demo/campanhas/semana-aberta/previews/painel.html`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run marca:criar -- <marca> --nome "…" [--idioma pt-PT]` | Cria a marca (ou completa o que falta, sem sobrescrever) |
| `npm run campanha:criar -- <m>/<c> --nome "…" [--orcamento N] [--fases a,b] [--plano arq]` | Cria a campanha e preserva o planejamento original |
| `npm run peca:criar -- <m>/<c> --slug … --formato … --familia … [--paginas N] [--fase f] [--data d] [--dados k1,k2] [--base m/c/p]` | Cria publicação com briefing e layout |
| `npm run previa -- <m>/<c>[/<p>]` | Renderiza prévias, aponta problemas e atualiza o painel |
| `npm run estado -- <m>/<c>[/<p>] [estado] [--motivo "…"]` | Lista, mostra ou muda estados |
| `npm run imagem:gerar -- <spec.json> [--executar] [--lote-autorizado]` | Gera ou edita imagens (simulação por padrão) |
| `npm run imagem:aprovar -- <arquivo> --nome <id> [--origem "…"]` | Copia a imagem escolhida para `assets/aprovados/` e registra |
| `npm run exportar -- <m>/<c>[/<p>]` | Exporta peças aprovadas para `final/` |
| `npm run validar -- [m[/c]]` | Confere configuração, arquivos, referências, estados e finais |
| `npm run painel -- [m/c] [--imagem]` | Regenera os painéis HTML |
| `npm run consumo -- [m[/c]]` | Relatório de consumo da OpenAI |
| `npm run servidor -- [--porta 4173]` | Abre os layouts no navegador para editar ao vivo |
| `npm run verify` | Typecheck + validação + testes |

Use `marca/avulsos/…` para posts sem campanha.

## Estrutura

```
config/          geracao.json (modelos, preços, limites) · exportacao.json (formatos)
templates/       base/ (CSS comum + fontes OFL) · teaser/ · institucional/ · informativo/ · promocional/
scripts/         comandos npm
src/             bibliotecas (estrutura, estados, render, painel, validação, imagens/)
tests/           testes (node:test), sempre com a API bloqueada
marcas/<marca>/  marca.json · identidade.md · marca.css · assets/ · referencias/ · posts-avulsos/ · campanhas/
```

Cada campanha tem: `campanha.md`, `campanha.css`, `plano-editorial.md`, `dados-aprovados.md`, `manifesto.json`, `referencias/`, `assets/{prompts,rascunhos,aprovados}/`, `pecas/{feed,stories}/<id>/`, `previews/` e `logs/`.
Cada publicação tem: `briefing.md`, `prompts/`, `imagens/`, `layout/index.html` + `style.css`, `final/` e `versoes/`.

## Estados e proteções

`Planejada → Em produção → Aguardando aprovação → Aprovada → Exportada`, além de `Bloqueada` (sempre com motivo).

- Dado comercial pendente em `dados-aprovados.md`, marcador `[PENDENTE]` no texto da arte, legenda, CTA ou layout, e dependência não aprovada **impedem** aprovação e exportação.
- A aprovação vale para uma versão exata. Se o layout, o CSS da marca ou da campanha, uma imagem ou uma fonte mudar depois, a exportação é recusada até nova aprovação.
- Cada envio para aprovação e cada reexportação guardam uma cópia em `versoes/`.
- Imagens geradas nunca sobrescrevem arquivos; aprovadas são imutáveis (o `validar` detecta alterações). Imagens de simulação não podem ser aprovadas.
- Arquivos de `referencias/` são inspiração: usá-los numa peça aprovada é erro de validação.

## Decisões técnicas

- **Servidor estático local** (só 127.0.0.1, sem dependências) para prévia e exportação. Ele serve apenas `marcas/`, `templates/` e o painel, nunca `.env`, `config/` ou código. Evita as restrições do `file://` com fontes e permite caminhos absolutos como `/marcas/...`.
- **Dimensões vêm da configuração**: `/_studio/formatos.css` é gerado de `config/exportacao.json`. Para criar um formato novo (ex.: quadrado 1080 × 1080), basta adicionar uma entrada.
- **Fontes locais com licença aberta** (Archivo e Newsreader, SIL OFL) como padrão neutro. As fontes oficiais de cada marca entram em `marcas/<m>/assets/fontes/` e são declaradas em `marca.css`.
- **Retentativas próprias** (o SDK roda com `maxRetries: 0`) para que cada tentativa fique registrada. Timeout nunca é repetido automaticamente, porque a OpenAI pode ter cobrado mesmo sem responder.
- **Referências reduzidas antes do envio** (lado máximo de 1536 px) para gastar menos tokens de entrada. Os originais não são alterados.
- **TypeScript 7, tsx, zod, sharp, openai 7.38.0**, todos com versão fixa. Os testes usam o `node:test` nativo.

## Limitações conhecidas

- O custo calculado depende de a API devolver `usage`. A documentação descreve esse campo como garantido só para `gpt-image-1`; quando ele não vier, o orçamento conta a estimativa e o relatório avisa.
- A checagem de contraste e de composição é visual (prévias + revisão do Claude). O diagnóstico automático cobre o técnico: fontes, imagens, dimensões, texto fora da arte ou da área segura, conteúdo cortado e imagens ampliadas.
- Só PNG por enquanto (JPEG e vídeo podem entrar depois).
