# Campanha — Black Friday 2026

> Documento central da campanha. Herda a identidade de `../../identidade.md`.
> Tokens visuais da campanha ficam em `campanha.css`; dados comerciais só em `dados-aprovados.md`.
> Briefing de origem: `plano-original/briefing-definitivo-black-friday-2026.md` (2026-11-04), que substitui o briefing completo de 2026-11-03.
> Âmbito: **só Instagram** (feed + Stories). Facebook, LinkedIn e anúncios pagos ficam fora (decisão do usuário em 2026-11-04).
> Direção criativa: **v2 "Linha de luz" — APROVADA pelo usuário em 2026-11-03** (peças-piloto 01, 05 e 07 — hoje 01, 05 e 08; as peças em si ainda passam pela aprovação final).
> **v3 (2026-11-18, a pedido do usuário):** mesma "Linha de luz", com mais ordem — grelha comum (cabeçalho com logótipo e etiqueta/progresso, corpo ancorado em baixo, rodapé com filete ou linha de luz contínua), fotos que se dissolvem no azul-noite (`.bf-foto-fusao`) em vez de velatura chapada, foto em todos os slides dos carrosséis, secções "Razão 0X"/"Pergunta 0X", texto de apoio maior. Classes v3 no fim de `campanha.css`. Aplicado a todo o feed (01–10) e, com `.bf-st`, a todos os Stories (s01–s13): foto em janela no topo, contagem limpa, preço no cartão do 08 com a linha de luz alinhada, fita de segurança no último dia.
> A v1 "Linha de segurança" (antes das referências) está guardada em `pecas/feed/<piloto>/versoes/*-proposta-v1/`.

## Objetivo
Gerar inscrições no curso de Técnico Superior de Segurança no Trabalho (TSST) durante a Black Friday Conclusão (campanha de 27 a 30/11/2026; hora de fim a confirmar).

Objetivos complementares (briefing §5): notoriedade da formação; relevância da Segurança no Trabalho; credibilidade da Conclusão; características do curso; esclarecer o requisito de licenciatura; tráfego qualificado para a landing page; explicar o pronto pagamento; reduzir dúvidas; incentivar a decisão no período promocional. Jornada: descoberta → interesse → consideração → confiança → inscrição; cada publicação responde a uma pergunta diferente.

- Idioma do conteúdo: português de Portugal (pt-PT).
- Só imagens estáticas: sem vídeo, Reels, GIF, motion ou animação.
- A Conclusão não comunica como loja de descontos: o desconto é incentivo, o valor está na formação.

## Público-alvo
Pessoas com licenciatura que pretendem desenvolver competências técnicas em Segurança no Trabalho:
- 1 — desenvolvimento profissional: licenciados que querem aprofundar conhecimentos e competências;
- 2 — novas áreas de atuação: licenciados interessados em explorar a Segurança no Trabalho;
- 3 — áreas relacionadas: formação superior e trabalho em ambientes técnicos, industriais, empresariais ou de gestão.

Tom: profissional, credível, claro, objetivo, próximo, informativo, persuasivo sem exageros, adequado ao mercado português (briefing §6).

## Mensagem central
**Invista hoje no profissional que quer ser amanhã.**
Três mensagens que a campanha tem de deixar: **valor** (540 horas e homologação ACT), **requisito** (licenciatura obrigatória) e **oportunidade** (499 €, exclusivo para pronto pagamento).

## Conceito criativo
**Linha de luz.** A Black Friday é a noite; a linha amarela de segurança acende-se e mostra o caminho para o profissional de amanhã.

As peças são escuras, com luz desenhada: uma luz fria de ambiente (o azul do logótipo) e uma luz quente junto da linha amarela e das palavras que importam. O resultado é sóbrio e premium, mais perto de uma marca de formação do que de uma loja em saldos.

A campanha evolui com as fases:
- **Interesse e confiança:** fundo azul-noite, linha fina e luz fria dominante.
- **Lançamento e conversão:** fundo preto, linha forte de ponta a ponta e luz quente atrás do preço.

## Fases de comunicação
| Fase | Objetivo | Período | Publicações |
|---|---|---|---|
| interesse (aquecimento) | Expectativa e valor da formação | 18–19/11 | 01, 02, s01–s03 (s04 cortado em 2026-11-18) |
| confianca (consideração) | Autoridade, credibilidade e qualificação (requisitos) | 20–25/11 | 03, 04, 05, 06, s05–s08 |
| lancamento | Antecipação e revelação da oferta | 26–27/11 | 07, 08, s09, s10 |
| conversao (encerramento) | Esclarecimento, reforço e fim (30/11) | 28–30/11 | 09, 10, s11–s13 |

## Direção de arte
### Famílias de layout
| Família | Peças | Como é |
|---|---|---|
| Cartaz (teaser) | 01, 07, s01, s09 | Foto com luz quente no sujeito e velatura azul-noite, ou campo noite com luz; assinatura Black Friday Conclusão; data em pílula acesa; sem preço |
| Institucional | 03, 04, s02, s05, s06 | Foto tratada ou campo azul-noite; título cheio; homologação só em texto |
| Informativo | 02, 05, 06, 09, s03, s07, s08 | Uma pergunta por página, em azul-noite (o 09, já na conversão, em preto); a luz muda de posição a cada página; respostas curtas e números na voz de luz; listas em cartão de vidro |
| Promocional | 08, 10, s10–s13 | Fundo preto, composição centrada, preço aceso num cartão de vidro sobre a linha de luz, condição de pagamento a fechar o cartão |

### Paleta da campanha
Provisória (briefing §7: preto, azul-escuro, amarelo e branco) até chegar a identidade oficial.

| Token | HEX | Uso | Contraste |
|---|---|---|---|
| `--cor-noite` | #0a1628 | Fundo das fases interesse e confiança | branco ≈ 18:1 · amarelo ≈ 11:1 |
| `--cor-preto` | #07090d | Fundo do lançamento e da conversão | amarelo ≈ 12:1 |
| `--cor-amarelo` | #ffc21a | Linha de luz, assinatura, preço, respostas curtas, vistos, CTA | preto sobre amarelo ≈ 12:1 |
| `--cor-branco` | #ffffff | Texto principal; faixa da condição de pagamento | — |
| `--cor-nevoa` | #a9b6c8 | Texto secundário | sobre noite ≈ 9:1 |
| luz fria | #2d9de1 | O azul do ponto do logótipo, **só como luz ambiente** (até 26 % de opacidade), nunca em texto | — |
| vidro | branco 7 % + contorno 20 % | Cartões e pílulas translúcidos | — |

### Hierarquia tipográfica
Família única: **Archivo** (SIL OFL, ficheiros locais em `templates/base/fontes/`), variável em peso e largura. A fonte do logótipo (tipo DIN) não é usada no texto: a tipografia oficial da marca está pendente.

| Papel | Estilo | Feed |
|---|---|---|
| Assinatura — "BLACK FRIDAY" | 250, largura 125 %, espaçada, amarela com brilho | 60–92 px |
| Assinatura — "CONCLUSÃO" | 800, largura normal | 88–134 px |
| Título | 760, largura normal, caixa-alta | 86–102 px |
| Voz de luz ("SIM.", "540") | 220, largura 125 %, amarela com brilho | 300–330 px |
| Preço | 760, amarelo com brilho | 320 px |
| Pílulas e CTA | 750–800, caixa-alta espaçada | 27–42 px |
| Texto | 300–500 | 30–46 px |
| Notas | 300 | 22–30 px (mínimo 22) |

### Fotografia e imagens
- Realismo cinematográfico: adultos em situações reais de trabalho ou estudo, contexto português, confiantes e concentrados (nunca a olhar para a câmara).
- Luz: chave quente (dourada) no rosto e nas mãos, ambiente frio azul-noite, profundidade de campo curta.
- EPI correto e completo; nunca uma situação insegura.
- Sujeito numa metade da imagem; a outra metade, escura e calma, fica para o texto.
- Texto nunca sobre foto crua: sempre com velatura azul-noite (`.bf-velatura`) ou num cartão de vidro.
- Fotos da Conclusão (se existirem e estiverem autorizadas) têm prioridade sobre geração. Nada de testemunhos, "formandos reais" ou certificações inventadas.
- Banco planeado (specs em `assets/prompts/`, todas só em simulação até à aprovação dos layouts):
  - `foto-inspecao-industrial` (01, s01);
  - `foto-estudo-elearning` (05 slide 2);
  - `foto-avaliacao-riscos` (02 slide 2 e 03, uma imagem diferente para cada);
  - `foto-prevencao` (02 slide 3);
  - `foto-profissional-capa` (02 slide 1, s03);
  - `foto-qualificacao` (06 slide 1).
- Não repetir a mesma foto em dias próximos (02 em 19/11 e 03 em 20/11; 05 em 24/11 e 06 em 25/11 com fotos diferentes).
- Ordem: layouts aprovados com fotos de simulação → exploração barata → produção só das escolhidas.
- Stories com foto (s01, s03): a imagem de exploração (1024 × 1536) fica ampliada 125 % no Story; na produção, gerar no tamanho do Story.

### Tratamentos visuais
- Luz ambiente desenhada (`.bf-luz`): uma fonte fria e uma quente, com posição e intensidade definidas por peça. Não é gradiente decorativo.
- Brilho só no amarelo: assinatura, voz de luz, preço, linha, vistos e CTA.
- Vidro (`.bf-vidro`, `.bf-pilula`): fundo translúcido com desfoque e contorno fino; contorno amarelo aceso para datas e destaques.
- "Preço habitual: 550 €" menor, dentro do cartão do preço, com o valor riscado em amarelo (planeamento de posts de 2026-11-04); só publica com a comparação validada.
- Assinatura "BLACK FRIDAY CONCLUSÃO" contida nas peças de preço (44/64 px no 08, 40/58 px no 10): o preço é a leitura principal.
- Palavra-chave em amarelo dentro da frase (ex.: "licenciatura").

### Elementos recorrentes
Definidos em `campanha.css`:
- `.bf-assinatura`: "BLACK FRIDAY" fina e acesa sobre "CONCLUSÃO" cheia.
- `.bf-linha`: a linha de luz; `--forte` no lançamento e na conversão.
- `.bf-luz`: luz ambiente.
- `.bf-titulo`: título cheio.
- `.bf-luminoso`: voz de luz.
- `.bf-vidro`: cartão de vidro.
- `.bf-pilula` (`--acesa`): pílula de vidro.
- `.bf-check`: visto em círculo amarelo.
- `.bf-realce`: palavra-chave em amarelo.
- `.bf-cta`: pílula amarela com seta desenhada.
- `.bf-progresso`: progresso do carrossel em traços, em vez de "2/7", que seria texto fora do briefing.
- `.bf-deslizar`: círculo com seta na capa do carrossel.
- `.bf-velatura`: velatura sobre a foto.
- `.bf-logo`: logótipo.
- `.bf-oferta`: cartão do preço (preço habitual opcional, 499 € aceso, condição de pagamento a fechar o cartão).
- `.bf-horizonte`: a linha de luz forte de ponta a ponta, por trás do cartão do preço.
- `.bf-anel`: anel aceso com visto (homologação; não é o logótipo da ACT).
- `.bf-numeral-fundo`: "27" gigante e desfocado ao fundo (07, s09).
- `.bf-cta--contorno`: CTA discreto, só contorno (interesse e confiança).
- `.bf-autocolante`: zona vazia reservada ao autocolante do Instagram (o contorno só aparece no navegador).
- `.bf-story` (`--centro`), `.bf-story__texto`, `__nota`, `__requisito`, `__cta`: grade e papéis de texto dos Stories.
- Temas: `.tema-noite` e `.tema-preto`.

### Adaptações por formato
- **Feed (1080 × 1350):** margem de 80 px; logótipo com pelo menos 200 px.
- **Carrossel:**
  - topo com o logótipo e o progresso;
  - capa com o círculo de deslizar e a linha de luz;
  - uma pergunta por slide, sempre na mesma posição (ancorada em baixo).
- **Story (1080 × 1920):**
  - tudo dentro da área segura (250 px no topo, 340 px na base, 64 px nas laterais);
  - logótipo no topo da área segura;
  - empilhamento vertical, com uma leitura por ecrã;
  - zona livre para autocolantes do Instagram: sondagem (18 e 19/11), perguntas (25/11), contagem decrescente (26/11), link (20, 23, 27, 28, 29 e 30/11) e partilha da publicação (19, 24 e 28/11). A zona fica entre o texto e a base da área segura, sem texto por baixo.
- Só Instagram: link na bio (página do curso até 26/11; landing page a partir de 27/11) e autocolantes de link nos Stories; post 08 fixado no perfil durante a campanha.

## Referências utilizadas
Pasta `referencias/`, recebidas do usuário em 2026-11-03. **Só inspiração**: nenhuma entra nas peças e nenhum layout é copiado. Leitura comum: fundo escuro com luz, contraste de pesos na tipografia, vidro, pessoas reais com luz quente.

| Arquivo | Representa | O que levamos | O que evitamos |
|---|---|---|---|
| `4fef9425….jpg` | "Black November" de um software jurídico: azul-marinho monocromático, "BLACK" fino e largo com brilho sobre a marca cheia, pílula de vidro com o valor | Fundo noite com luz; assinatura fina/cheia; pílulas de vidro | Composição centrada em todas as peças (só no promocional) |
| `9ceb990e….jpg` (e a cópia idêntica `… (1).jpg`) | Mesma campanha: "maior do que uma campanha de descontos", numerais gigantes desfocados ao fundo, ícones em círculos acesos | A postura (valor antes do desconto); numeral gigante de fundo para 07 e s09 ("27"); vistos em círculo aceso | Fila de ícones genéricos |
| `f5e1a222….jpg` | Operadora de internet: foto quente de uma mulher com portátil, cartão de vidro com o preço, número grande com unidade pequena | Cartão de vidro do preço (08); luz quente na pessoa; número grande com unidade pequena | Texto legal miúdo; avatares; excesso de informação |
| `bf2e47d6….jpg` | Grelha de 4 posts de operadora: pessoas em luz quente, palavra-chave na cor de destaque, visto em círculo, pílula "arraste" | Palavra-chave em amarelo; visto em círculo; indicação de deslizar | Formas geométricas soltas; cores fora da paleta |
| `d2d61385….jpg` | Franchising (16:9): pessoa sorridente com portátil, contraste cheio/contorno, cartões de informação | Pessoas reais e confiantes; contraste de pesos | Promessas de retorno; forma vermelha por trás da pessoa |
| `08f28f45….jpg` | Story de Black Friday genérico: brilho central no escuro, número numa caixa | Luz central atrás do número (08) | Vermelho; "% OFF"; "No code needed" |
| `3a3b9bee….jpg` e `9f8a99e3….jpg` | Black Friday de varejo: neon 3D, fumo, contentor com a contagem "faltam 03 dias", datas no topo | Contagem e datas para 26/11 (07, s09), em tipografia plana | Neon 3D; fumo; laranja e vermelho; tom de loja |
| `5df8ab13….jpg` | Black Friday com cupão 3D dourado e título em degradê laranja | Confirma o que evitar | 3D; degradê no texto; "até 90%"; "frete grátis" |

## Variações visuais permitidas
- Teaser e institucional: com foto (luz quente + velatura) ou em campo noite com luz.
- Numeral gigante desfocado ao fundo nas peças de contagem (07, s09).
- Linha de luz fina (interesse e confiança) ou forte, de ponta a ponta (lançamento e conversão).
- Composição alinhada à esquerda (interesse e confiança) ou centrada (promocional).

## Regras de consistência
- Logótipo negativo em todas as peças.
- Amarelo reservado à linha, à assinatura, ao preço, às respostas curtas, aos vistos e ao CTA.
- 499 € só a partir de 27/11 e sempre com "Exclusivo para pronto pagamento" no mesmo bloco do preço.
- "Licenciatura obrigatória" visível nas peças sobre requisitos e nas principais peças comerciais (briefing §4).
- Títulos com cortes de linha intencionais; nenhuma palavra-chave separada do seu complemento.

## Elementos obrigatórios
- Logótipo da Conclusão.
- Peças comerciais, por ordem de hierarquia (briefing §15): campanha, curso, 499 €, Exclusivo para pronto pagamento, Licenciatura obrigatória, data de encerramento, CTA.

## Restrições
- Sem logótipo da ACT (não autorizado): homologação só em texto.
- Não inventar logótipo nem substituir a identidade real; o logótipo usado é o oficial (versões transparentes derivadas do PNG).
- Não prometer emprego, salário, certificações adicionais ou progressão garantida; não apresentar a formação como totalmente online.
- Não inventar prestações, códigos, descontos acumuláveis, vagas, "oferta prolongada" ou "termina à meia-noite"; não inventar o URL da landing page.
- Nada de vídeo ou animação; nada de neon 3D, fumo ou objetos 3D de varejo.

## Decisões aprovadas
| Data | Decisão | Aprovada por |
|---|---|---|
| 2026-11-03 | Validar as peças-piloto (01, 05, 07) antes de produzir as restantes | Usuário (conversa) |
| 2026-11-03 | Direção criativa v2 "Linha de luz" aprovada; avançar com as restantes publicações | Usuário (conversa) |
| 2026-11-04 | Briefing definitivo adotado; só Instagram (10 posts no feed, 4 carrosséis, 31 Stories = 61 imagens) | Usuário (conversa) |
| 2026-11-04 | Layouts primeiro, com fotos de simulação; imagens com a OpenAI só depois da aprovação dos layouts | Usuário (conversa, 2026-11-03) |
