# Campanha — Ano Novo 2027

> Documento central da campanha. Herda a identidade de `../../identidade.md`.
> Tokens visuais da campanha ficam em `campanha.css`; dados comerciais só em `dados-aprovados.md`.
> Briefing de origem: `plano-original/briefing-ano-novo-2027-2026-12-14.md`, complementado na conversa de 2026-12-14 (ver `plano-editorial.md`).
> Âmbito: Instagram (6 publicações no feed, 2 Stories) e 1 vídeo de chamada. A landing page é repaginada num projeto à parte.
> Linha editorial: **proposta em 2026-12-14, a aprovar pelo Rodrigo.**
> Direção de arte: **ponto de partida definido pelo Rodrigo em 2026-12-14 (clara, azul da Conclusão, sem escuro). Fecha com a landing page repaginada; o post 01 é a peça-piloto.**

## Objetivo
Gerar inscrições no curso de Técnico Superior de Segurança no Trabalho (TSST) durante a campanha de Ano Novo (datas em `dados-aprovados.md`).

Objetivos complementares: manter a notoriedade conquistada na Black Friday, explicar o curso a quem chega agora e levar tráfego qualificado para a landing page.

- Idioma do conteúdo: português de Portugal (pt-PT).
- A Conclusão não comunica como loja de descontos: o preço é incentivo, o valor está na formação.

## Público-alvo
Pessoas com formação superior (do bacharelato ao doutoramento) que querem desenvolver competências técnicas em Segurança no Trabalho:
- quem quer reorientar a carreira e tem formação superior noutra área;
- quem já trabalha perto da área (indústria, construção, recursos humanos, gestão) e quer aprofundar a prevenção;
- quem quer valorizar o percurso com uma formação técnica homologada, conciliável com a vida profissional.

Tom: profissional, credível, claro e próximo. Otimista, sem euforia de festas. Persuasivo sem exageros.

## Mensagem central
**2027: o ano do seu próximo passo.**

Três pilares, um por momento da campanha:
| Pilar | O que diz | Peças |
|---|---|---|
| Decisão | O ano novo é o momento de decidir o próximo passo profissional | 01, 03, s01, vídeo |
| Valor | 540 horas, homologação ACT, e-learning com prática, para quem tem formação superior | 02, 04, vídeo |
| Oportunidade | 499 € até ao fim de janeiro | 01, 03, 04, 05, 06, s01, s02 |

## Conceito criativo
**O próximo passo.** A landing page já convida a "dar o próximo passo para se tornar Técnico Superior de Segurança no Trabalho". A campanha liga essa frase à virada do ano: 2027 é o ano em que o passo é dado.

A Black Friday era a noite, com uma linha de luz. O Ano Novo é a manhã: fundo claro, o azul da Conclusão e espaço para respirar.

## Fases de comunicação
| Fase | Objetivo | Período | Publicações |
|---|---|---|---|
| fecho-do-ano | Abrir a campanha e explicar o curso | 16 a 30/12 | 01, s01, vídeo, 02 |
| ano-novo | Retomar depois das festas | 01 a 10/01 | 03 |
| consideracao | Responder às dúvidas | 11 a 24/01 | 04 |
| ultima-semana | Prazo e encerramento | 25 a 31/01 | 05, 06, s02 |

## Direção de arte
### Famílias de layout
| Família | Peças | Como é |
|---|---|---|
| Promocional | 01, 03, 05, 06, s01, s02 | Título da campanha, curso e bloco do preço (499 €, condição e prazo juntos) |
| Informativo | 02, 04 | Uma pergunta por slide, sempre na mesma posição; cabeçalho com logótipo e progresso |

### Paleta da campanha
Ponto de partida. A paleta oficial da Conclusão continua por receber; só o azul está confirmado pelo logótipo e pela loja online. Os valores finais ficam em `campanha.css` depois de a landing page ser aprovada.

| Token | HEX | Uso |
|---|---|---|
| `--cor-azul` | #2d9de1 | Cor principal: fundos de destaque, botões, grafismos. Para texto pequeno, usar o azul escuro |
| `--cor-azul-escuro` | #14608f | Títulos e texto sobre fundo claro, quando o azul principal não tem contraste suficiente |
| `--cor-azul-claro` | #eaf5fc | Fundos suaves e cartões |
| `--cor-branco` | #ffffff | Fundo predominante |
| `--cor-tinta` | #343434 | Texto principal (o cinzento das letras do logótipo) |

Atenção ao contraste: texto branco sobre #2d9de1 só em corpo grande e pesado (títulos, botões). Texto corrido sobre azul usa o azul escuro como fundo.

### Hierarquia tipográfica
Família única: **Archivo** (SIL OFL, ficheiros locais em `templates/base/fontes/`), como na Black Friday. A tipografia oficial da marca continua pendente. Nada abaixo de 22 px.

### Fotografia e imagens
- Luz natural e clara; ambientes de trabalho e de estudo reais. Sem tratamento escuro.
- Adultos, contexto português, confiantes e concentrados. Equipamento de proteção correto e completo; nunca uma situação insegura.
- Fotos da Conclusão têm prioridade. Depois, as fotos de banco já usadas na Black Friday (`../black-friday-2026/assets/rascunhos/banco/`, licenças em `FONTES.md`) e bancos gratuitos com licença comercial.
- Sem geração de imagens com a OpenAI.
- Nada de testemunhos, "formandos reais" ou certificações inventadas.

### Tratamentos visuais
A definir com a landing page. Texto nunca sobre foto crua: sempre sobre uma área de cor ou um cartão.

### Elementos recorrentes
A definir em `campanha.css` a partir do post 01 (peça-piloto): etiqueta "CAMPANHA DE ANO NOVO", bloco do preço, botão, progresso do carrossel.

### Adaptações por formato
- **Feed (1080 × 1350):** margem de 80 px; logótipo com pelo menos 200 px.
- **Carrossel:** topo com logótipo e progresso; uma pergunta por slide, sempre na mesma posição.
- **Story (1080 × 1920):** tudo dentro da área segura (250 px no topo, 340 px na base, 64 px nas laterais); zona livre para o autocolante de link.

## Referências utilizadas
| Arquivo | Representa | Uso (inspiração / autorizado para publicação) |
|---|---|---|
| `../black-friday-2026/` | Campanha anterior do mesmo curso | Referência de estrutura, de grelha e de método. O visual escuro não é reaproveitado |

## Variações visuais permitidas
Fundo branco ou fundo azul, alternando entre peças para dar ritmo ao perfil.

## Regras de consistência
- Logótipo positivo (letras cinzentas, ponto azul) sobre fundo claro; negativo sobre azul.
- 499 € sempre com "Exclusivo para pronto pagamento" e o prazo no mesmo bloco.
- "Preço habitual: 550 €" riscado, menor que 499 € e dentro do bloco do preço, só nas peças em que o briefing o indica.
- Requisito de acesso visível nas peças comerciais do feed.
- Títulos com cortes de linha intencionais; nenhuma palavra-chave separada do seu complemento.

## Elementos obrigatórios
- Logótipo da Conclusão.
- Peças comerciais, por ordem de hierarquia: campanha, curso, 499 €, condição de pagamento, prazo, requisito, CTA.

## Restrições
- Sem fundo escuro: era a linguagem da Black Friday.
- Sem logótipo da ACT: homologação só em texto.
- Não prometer emprego, salário, certificações adicionais ou progressão garantida; não apresentar a formação como totalmente online.
- Não inventar prestações, códigos, vagas, "oferta prolongada" ou hora de fim.
- Nada de fogo de artifício, champanhe ou clichés de passagem de ano.

## Decisões aprovadas
| Data | Decisão | Aprovada por |
|---|---|---|
| 2026-12-14 | Linha visual clara, com o azul da Conclusão como cor principal; sem fundo escuro | Rodrigo (conversa) |
| 2026-12-14 | Campanha enxuta: no máximo 8 posts e 1 vídeo de cerca de 1 minuto | Rodrigo (conversa) |
| 2026-12-14 | Posts, Stories e vídeo produzidos por outro designer da equipa; landing page e planejamento pelo Rodrigo | Rodrigo (conversa) |
| 2026-12-14 | Preços, valores e condições iguais aos da Black Friday: 499 €, exclusivo para pronto pagamento, preço habitual 550 € | Rodrigo (conversa) |
