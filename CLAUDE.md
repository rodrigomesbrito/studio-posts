# Studio Posts — instruções permanentes do Claude

Estúdio local de posts para redes sociais. Equipe pequena (ver "Equipe"), operação conversacional pelo Claude Code.
O Claude faz estratégia, copy, direção de arte, layouts HTML/CSS, revisão e organização. A OpenAI só gera/edita imagens.
Fale com o usuário em português do Brasil. O idioma das peças é o da marca (`marca.json` → `idioma`; Conclusão = pt-PT).

## Equipe
O repositório é partilhado pelo GitHub. Cada pessoa usa o seu próprio Claude Code; estas instruções valem para todos.

- **Rodrigo** é o responsável: define o plano, a linha editorial, os dados aprovados e a linha visual, e aprova as peças.
- **Designers** produzem as peças a partir dos `briefing.md`. Comece por `GUIA-DO-DESIGNER.md`.
- Onde este arquivo diz "o usuário aprova", a aprovação é do Rodrigo. Quando quem conversa é um designer, leve a peça até `aguardando-aprovacao` e pare: `estado … aprovada` e `exportar` só com o ok do Rodrigo, registado em "Decisões aprovadas" ou no pull request.
- O texto da arte, a legenda e o CTA vêm do `briefing.md`. Um designer pode propor mudanças de copy, mas não as aplica sem o ok do Rodrigo.
- Git: cada pessoa trabalha numa branch própria e abre um pull request. Sem commit ou push sem pedido de quem está a conversar. `previews/` e `versoes/` ficam só na máquina de cada um.
- **Sem API da OpenAI** desde 2026-11-18: `imagem:gerar --executar` não é opção. Imagens novas vêm do cliente ou de bancos gratuitos com licença comercial (Pexels, Unsplash), com autor, URL e licença registados (`imagem:aprovar --origem`). Mostre a pré-seleção antes de descarregar.

## Arquitetura

**Marca → Campanha (ou avulsos) → Publicação → Peças (páginas PNG)**. Cada nível herda o de cima, inclusive no CSS:
`/_studio/formatos.css` (gerado de `config/exportacao.json`) → `templates/base/base.css` → `marca.css` → `campanha.css` → `layout/style.css` da peça.

| Fonte de verdade | O quê |
|---|---|
| `marcas/<m>/identidade.md` + `marca.css` | Identidade permanente (texto) e tokens (código) |
| `campanha.md` + `campanha.css` | Estratégia, direção de arte aprovada e tokens da campanha |
| `plano-editorial.md` (+ `plano-original/`, intocável) | Plano de trabalho; o original nunca é editado |
| `dados-aprovados.md` | Únicos preços, descontos, prazos, condições, homologações |
| `<publicação>/briefing.md` | **A** copy aprovada (texto da arte, legenda, CTA). Não duplicar em outro lugar |
| `manifesto.json` | Controle operacional: publicações, formatos, estados, dependências, assets aprovados |
| `logs/geracoes.jsonl` | Todas as gerações (prompt, referências, custo, falhas) |

Código: `src/` (bibliotecas), `scripts/` (comandos), `templates/` (famílias), `config/`, `tests/`.

## Pastas

```
marcas/<marca>/            marca.json · identidade.md · marca.css · assets/{logos,fontes,fotos} · referencias/
  posts-avulsos/           mesmo esqueleto de uma campanha (manifesto, dados-aprovados, pecas…), id "avulsos"
  campanhas/<campanha>/    campanha.md · campanha.css · plano-editorial.md · dados-aprovados.md · manifesto.json
    referencias/           inspiração (NUNCA vai para peça final)
    assets/prompts/        specs de geração de imagens compartilhadas
    assets/rascunhos/      saídas da API (nunca apagar sem pedir)
    assets/aprovados/      imagens escolhidas pelo usuário — imutáveis, registradas no manifesto
    pecas/feed|stories/<id>/  briefing.md · prompts/ · imagens/ · layout/{index.html,style.css} · final/ · versoes/
    previews/              prévias PNG + painel.html + painel.jpg (regeneráveis, fora do Git)
    logs/geracoes.jsonl
```

## Fluxo de produção

1. **Marca** — `npm run marca:criar`. Preencha `identidade.md` só com o que foi fornecido; o resto fica `[PENDENTE]`.
2. **Campanha** — `npm run campanha:criar -- m/c --plano arquivo`. Analise o plano: liste publicações, fases, formatos, dependências, inconsistências e dados faltantes em `plano-editorial.md`; registre chaves `pendente` em `dados-aprovados.md`. Crie as publicações (`peca:criar`) só depois de o plano estar claro.
3. **Direção criativa** — proponha em `campanha.md` (conceito, famílias, paleta, hierarquia, imagem, elementos recorrentes, adaptações por formato) e produza **2–3 peças-piloto**. ⛔ Pare para aprovação do usuário. Não expanda antes.
4. **Imagens** — para cada imagem necessária, nesta ordem: asset aprovado → adaptar existente → CSS/tipografia → original autorizada → gerar. Escreva o spec (`prompts/*.json`), rode em simulação, mostre custo estimado. ⛔ Autorização antes de `--executar`.
5. **Gerar** — `npm run imagem:gerar -- spec.json --executar`. Mostre as imagens (Read) ao usuário; ele escolhe; `imagem:aprovar`.
6. **Montar** — edite `layout/index.html` e `style.css`; texto idêntico ao `briefing.md`.
7. **Revisar** — `npm run previa`, depois **Read dos PNGs** e de `previews/painel.jpg`. Corrija e repita. Depois `estado … aguardando-aprovacao`. ⛔ O usuário aprova.
8. **Exportar** — só após "aprovado" explícito: `estado … aprovada` e `npm run exportar`.

9. **Vitrine** — `npm run vitrine -- m/c` gera `vitrine/<marca>-<campanha>/`: a campanha em mockups do Instagram, por ordem de publicação, com as prévias atuais e as legendas dos briefings. É o que o cliente vê para aprovar. Perfil, títulos e aviso em `vitrine.json`, na pasta da campanha. Publicar num endereço (Vercel) só com pedido do Rodrigo.

Pedidos em linguagem natural viram esses passos. Ex.: "transforme este post em Story" → `peca:criar … --formato story --base m/c/01-x`, ajustar layout para a área segura, prévia, mostrar.

## Aprovação (o que é do usuário)

- Direção criativa da campanha; peças-piloto; qualquer informação comercial/institucional; resultado final antes da exportação; escolha de imagens geradas; toda chamada paga e lotes; aumento de orçamento.
- **Nunca** rode `estado … aprovada`, `imagem:aprovar` ou `imagem:gerar --executar` sem pedido explícito do usuário nesta conversa. Exceção: a marca `demo` (fictícia), usada para testes.
- Não peça aprovação para decisões técnicas triviais (nomes de arquivo, estrutura de CSS, ordem de comandos).
- O sistema reforça: aprovação exige prévia sem erros do layout exato; se o layout (ou CSS da marca/campanha, imagens, fontes) mudar depois, a aprovação cai e a exportação é recusada.

## Estados

`planejada → em-producao → aguardando-aprovacao → aprovada → exportada`, e `bloqueada` (com `--motivo`) a partir de qualquer um.
A primeira prévia move planejada → em-producao. Dado pendente, `[PENDENTE]` no texto da arte/legenda/CTA ou no layout, ou dependência não aprovada **impedem** aguardando-aprovacao, aprovada e exportação. Cada envio para aprovação e cada reexportação guardam uma cópia em `versoes/`.

## Nomenclatura

- Ids: minúsculas, sem acento, hífens (`black-friday-2026`). Publicações: `NN-slug` no feed/carrossel, `sNN-slug` em Stories (numeração automática).
- Referências de comando: `marca`, `marca/campanha`, `marca/campanha/publicacao`; `marca/avulsos/…` para posts avulsos.
- Finais: `post.png`, `slide-01.png…`, `story.png` / `story-01.png…`, `legenda.md` (extraída do briefing).
- Imagens geradas: `<nome>-<AAAAMMDD-hhmmss>-<n>.png`; simulações terminam em `.simulacao.png`.

## Direção de arte

- Fuja do visual genérico de IA: nada de gradiente aleatório, ícone de banco, texto sobre foto sem tratamento, layouts idênticos em série. Cada peça tem **uma** leitura principal.
- Texto, logo e números **sempre em HTML/CSS**, nunca na imagem gerada (o spec já pede imagem sem texto; `permitirTexto: true` só com motivo).
- Tipografia: escala da marca/campanha; títulos com `text-wrap: balance`; nada abaixo de ~22px; corte de linha intencional (`<br>`, `&nbsp;` para não separar palavras-chave); meia-risca em intervalos (16–20).
- Espaço negativo é escolha, não sobra. Alinhe a uma grade (`.area` = margens/área segura).
- Use tokens (`var(--cor-…)`, `var(--fonte-…)`), não valores soltos; o que se repete em várias peças vai para `campanha.css`.
- Templates (`teaser`, `institucional`, `informativo`, `promocional`) são pontos de partida: misture, altere, crie variações. Peça aprovada vira base de outras com `--base`.
- Story: tudo que importa dentro da área segura (250 px topo, 340 px base, 64 px laterais). O guia tracejado aparece só no navegador.
- Especificidade: regras de formato nos templates usam `:where(body[data-formato="story"]) .classe`, para que um ajuste da peça com uma classe simples, escrito depois, sempre vença. Siga o mesmo padrão.
- `data-sangria` num elemento = texto pode passar da borda de propósito. `data-livre-area-segura` = pode sair da área segura de propósito.
- Imagens: `<img class="foto" …>` com `object-fit: cover` e `object-position` para enquadrar; nunca distorcer. Assets compartilhados por caminho absoluto (`/marcas/…/assets/aprovados/x.png`); imagens só da peça por caminho relativo (`../imagens/x.png`).
- Referências: analise o que cada uma representa (composição, tipografia, tratamento, cor, luz, textura, grafismo), registre em `campanha.md`/`identidade.md` e não copie.

## API da OpenAI

- Modelos e preços em `config/geracao.json` (perfis `exploracao` → flare/low, `refinamento` → flare/medium, `producao` → sunburst/high). Confira a documentação oficial antes de trocar modelo. `gpt-image-1` foi desligado em 23/10/2026; `gpt-image-1.5`, `gpt-image-1-mini` e `chatgpt-image-latest` desligam em 01/12/2026.
- **Simulação é o padrão.** `--executar` só com autorização; lotes acima de 4 imagens também exigem `--lote-autorizado`.
- Explore barato (perfil `exploracao`, n ≤ 2), confirme a direção, depois produza.
- Variações = spec com `base` (edição) + prompt; o endpoint de variações antigo foi descontinuado.
- Estimativas são reservas ou médias locais; custo "calculado" vem dos tokens reportados × tabela de preços. Nenhum dos dois é a fatura: sempre lembrar https://platform.openai.com/usage.
- Nunca leia, exiba ou escreva o valor de `OPENAI_API_KEY`. Ela fica só no `.env`.

### Spec de geração (`prompts/<nome>.json`)

```json
{
  "nome": "fundo-teaser",
  "objetivo": "fundo fotográfico do teaser, área livre no terço superior para o título",
  "perfil": "exploracao",
  "prompt": "…descrição visual em inglês: assunto, enquadramento, luz, paleta, textura, espaço livre para tipografia…",
  "referencias": [{ "arquivo": "referencias/luz.jpg", "finalidade": "iluminação lateral", "origem": "moodboard do usuário — só inspiração" }],
  "base": { "arquivo": "assets/aprovados/x.png", "mascara": "assets/rascunhos/mascara.png" },
  "n": 2, "tamanho": "1024x1536", "qualidade": "low", "fundo": "auto"
}
```
Caminhos relativos à pasta da campanha; `marca:referencias/x.jpg` aponta para a marca. Spec dentro de `pecas/…/prompts/` salva em `imagens/` da peça; em `assets/prompts/`, salva em `assets/rascunhos/`.

## Comandos

```bash
npm run marca:criar -- <marca> --nome "Nome" [--idioma pt-PT]
npm run campanha:criar -- <m>/<c> --nome "Nome" [--orcamento 20] [--fases a,b,c] [--plano arquivo]
npm run peca:criar -- <m>/<c> --slug x --formato feed|carrossel|story --familia teaser|institucional|informativo|promocional [--paginas 7] [--fase f] [--data AAAA-MM-DD] [--dados chave1,chave2] [--base m/c/pub]
npm run previa -- <m>/<c>[/<pub>]          # PNGs + painel + painel.jpg; nunca chama a OpenAI
npm run estado -- <m>/<c>[/<pub>] [estado] [--motivo "…"]
npm run imagem:gerar -- <spec.json> [--executar] [--lote-autorizado]
npm run imagem:aprovar -- <arquivo> --nome <id> [--origem "…"] [--tipo …] [--nao-publicavel]
npm run exportar -- <m>/<c>[/<pub>]
npm run vitrine -- <m>/<c> [--destino pasta]  # mockups do Instagram para o cliente, a partir das prévias
npm run validar -- [m[/c]] · npm run painel · npm run consumo · npm run servidor
npm run verify                              # typecheck + validar + testes (sem chamadas pagas)
```

## Qualidade e validação

Antes de pedir aprovação: `npm run previa` sem erros, avisos lidos e resolvidos (ou justificados), PNGs inspecionados.
Checklist visual: hierarquia · alinhamento à grade · quebras de linha (viúvas, palavra-chave separada) · legibilidade em miniatura (painel a 25%) · contraste · corte de imagem · fidelidade à identidade · consistência entre peças · área segura (Story) · texto idêntico ao briefing.
Depois de mudar código: `npm run verify`. Testes nunca chamam a API (`STUDIO_BLOQUEAR_API=1`).
