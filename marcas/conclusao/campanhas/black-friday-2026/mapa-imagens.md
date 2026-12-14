# Mapa de imagens — Black Friday 2026

> Proposta de 2026-11-04, a aprovar pelo usuário. Nada foi gerado.
> Regra (pedido do usuário, 2026-11-04): todas as peças têm uma imagem. Nos carrosséis, pelo menos o slide 1. As imagens podem ser fundos criativos, sem pessoas, na linha das referências: escuro, luz suave, vidro, brilho quente. Composição limpa e leitura sempre garantida com velatura.
> Stories: a imagem do dia vai no 1.º ecrã. Nos ecrãs seguintes do mesmo dia, a mesma imagem fica desfocada e mais escura, o que dá continuidade sem poluir.

## Banco de imagens (11 specs)
| Id | Tipo | O que mostra | Estado |
|---|---|---|---|
| P1 `foto-inspecao-industrial` | pessoa | Técnica de segurança com EPI a inspecionar uma instalação industrial, luz baixa | spec existente |
| P2 `foto-profissional-capa` | pessoa | Profissional de Segurança no Trabalho confiante, retrato de contexto | spec existente |
| P3 `foto-avaliacao-riscos` | pessoa | Avaliação de riscos com prancheta/tablet num pavilhão (2 opções: uma para o 02 e outra para o 03) | spec existente |
| P4 `foto-prevencao` | ambiente | Ambiente de trabalho seguro; linha amarela do chão a conduzir o olhar | spec existente |
| P5 `foto-estudo-elearning` | pessoa | Adulto a estudar em casa ao fim do dia, portátil, luz de candeeiro | spec existente |
| P6 `foto-qualificacao` | pessoa | Licenciada num escritório com vista industrial ao anoitecer, capacete na mão (2 opções) | spec existente |
| F1 `fundo-noite-industrial` | fundo | Zona industrial à noite, desfocada: luzes âmbar em bokeh, céu azul-noite, sem pessoas | **novo** |
| F2 `fundo-linha-luz` | fundo | Chão de betão escuro com uma linha amarela acesa em perspetiva e névoa leve: o conceito "Linha de luz" em foto (2 opções) | **novo** |
| F3 `fundo-capacete` | fundo | Capacete branco de segurança sobre superfície escura, luz de recorte quente, muito espaço livre | **novo** |
| F4 `fundo-estudo` | fundo | Natureza-morta de secretária: caderno, portátil fechado, óculos e capacete, luz quente de candeeiro (2 opções) | **novo** |
| F5 `fundo-abstrato-luz` | fundo | Fundo abstrato azul-noite/preto com painéis de vidro e brilho âmbar suave por trás (na linha das referências 4fef9425, 9ceb990e e 08f28f45, sem vermelho nem 3D de loja) | **novo** |

## Feed
| Post | Onde | Imagem | Notas de layout |
|---|---|---|---|
| 01 Black Friday está a chegar | fundo inteiro | P1 | já montado |
| 02 Cinco razões | slides 1, 2, 3 | P2 · P3 (opção 1) · P4 | slides 4–7 continuam gráficos |
| 03 Não se improvisa | fundo inteiro | P3 (opção 2) | já montado |
| 04 Homologada pela ACT | metade superior, atrás do anel e do título | F3 | **novo no layout** |
| 05 Tudo sobre o curso | slide 1 (capa) · slide 2 | F4 (opção 1) · P5 | **capa nova no layout** |
| 06 É para si? | slide 1 | P6 (opção 1) | já montado |
| 07 É amanhã! | fundo inteiro, atrás do "27" | F5 | **novo**; o "27" desfocado mantém-se |
| 08 Lançamento 499 € | fundo inteiro; a linha da foto alinha com a linha do cartão | F2 (opção 1) | **novo**; velatura forte no centro, onde fica o preço |
| 09 Dúvidas | slide 1 (capa) | F4 (opção 2), em tom preto | **capa nova no layout** |
| 10 Último dia | fundo inteiro | F2 (opção 2) | **novo**; mesma linguagem do 08 |

## Stories (a imagem do dia vai no 1.º ecrã e aparece desfocada nos outros ecrãs desse dia)
| Story | Dia | Imagem | Coerência |
|---|---|---|---|
| s01 | 16/11 | P1 | mesmo dia do post 01 |
| s02 sondagem licenciatura | 17/11 | P6 (opção 2) | antecipa o carrossel 06 |
| s03 | 18/11 | P2 | mesmo dia do 02 |
| s04 sondagem curso | 19/11 | F1 | dia sem post |
| s05 | 20/11 | P3 (opção 2) | mesmo dia do 03 |
| s06 | 23/11 | F3 | mesmo dia do 04 |
| s07 | 24/11 | P5 | mesmo dia do 05 |
| s08 | 25/11 | P6 (opção 1) | mesmo dia do 06 |
| s09 | 26/11 | F5 | mesmo dia do 07 |
| s10 | 27/11 | F2 (opção 1) | mesmo dia do 08 |
| s11 | 28/11 | F4 (opção 2) | mesmo dia do 09 |
| s12 | 29/11 | F1 | dia sem post |
| s13 | 30/11 | F2 (opção 2) | mesmo dia do 10 (exemplo do usuário: fundo criativo, sem pessoa) |

## Regras de uso
- Uma imagem por tema, sem repetir a mesma foto em dias seguidos no feed. Nos Stories, repetir a imagem do post do mesmo dia é intencional.
- Texto sempre sobre zona tratada: velatura azul-noite (até 25/11) ou preta (a partir de 26/11).
- Nada de texto, logótipos, números ou preços dentro das imagens geradas; tudo isso fica no HTML.
- EPI correto e nenhuma prática insegura; sem vermelho, neon 3D, fumo ou objetos de loja.

## Geração (só depois do ok)
1. Exploração: 11 specs × 2 opções = 22 imagens em 1024 × 1536 (perfil `exploracao`), que servem ao feed e aos Stories. Estimativa ≈ US$ 0,15–0,35, a confirmar na simulação.
2. O usuário escolhe; aprovação com `imagem:aprovar`.
3. Produção só das escolhidas (perfil `producao`). Nos Stories, 1024 × 1536 fica ampliado 125 %: antes da produção, confirmar na documentação oficial se há um tamanho vertical maior.

## Exploração gerada (2026-11-04) — escolha proposta, a aprovar pelo usuário
22 imagens em `assets/rascunhos/` (perfil exploracao, custo calculado ≈ US$ 0,13). Montadas nos layouts como proposta; nenhuma aprovada.

| Spec | Opção proposta | Onde | Nota |
|---|---|---|---|
| foto-inspecao-industrial | 2 (072306-2) | 01, s01 | |
| foto-profissional-capa | 2 (072320-2) | 02 slide 1, s03 | |
| foto-avaliacao-riscos | 1 → 02 slide 2 · 2 → 03, s05 | | **as duas opções são quase iguais** (mesma técnica, mesmo cenário): 02 e 03 ficam repetidos — propor 1 variação nova para o 03 |
| foto-prevencao | 1 (072403-1) | 02 slide 3 | |
| foto-estudo-elearning | 1 (072419-1) | 05 slide 2, s07 | |
| foto-qualificacao | 1 → 06, s08 · 2 → s02 | | |
| fundo-linha-luz | 1 → 08, s10 · 2 → 10, s13 | | |
| fundo-capacete | 1 (072508-1) | 04, s06 | |
| fundo-estudo | 1 → 05 slide 1 · 2 → 09, s11 | | |
| fundo-noite-industrial | 1 (072537-1) | s04 e s12 | a opção 2 tem fumo de chaminé (leitura de poluição) — evitada |
| fundo-abstrato-luz | 1 (072550-1) | 07, s09 | |

Fotos 1024 × 1280 nos Stories (s02, s05, s07, s08) ficam ampliadas até ~150 %; a produção tem de ser feita no tamanho do Story.
