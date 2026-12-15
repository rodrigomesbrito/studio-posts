# Plano editorial — Ano Novo 2027

> Origem: `plano-original/briefing-ano-novo-2027-2026-12-14.md` — recebido do usuário na conversa em 2026-12-14 (7 linhas; sha256 f0ecf3c46a80), complementado na mesma conversa (ver "Alterações em relação ao original").
> O planejamento original fica preservado em `plano-original/` e nunca é editado.
> Este arquivo é a versão de trabalho. Mudança em texto, data ou informação aprovada só com registro em "Alterações em relação ao original".
> **Estado: PROPOSTA v3 (2026-12-14), a aprovar pelo Rodrigo.** As 8 publicações estão criadas, com a copy proposta em cada `briefing.md`.

## Quem faz o quê
| Entrega | Quem | Onde |
|---|---|---|
| Planejamento, linha editorial e dados aprovados | Rodrigo | este projeto (Studio Posts) |
| Linha visual da campanha (paleta, tipografia, elementos) | Rodrigo | `campanha.md` e `campanha.css`, a partir da landing page |
| Landing page repaginada | Rodrigo | projeto `landing-page-conclusao-black` (fora deste repositório) |
| Posts e Stories | Designer | este projeto, pelo fluxo do `CLAUDE.md` |
| Vídeo de chamada | Designer | ferramenta dele, a partir de `video/briefing.md` |
| Aprovação final de cada peça | Rodrigo | — |

A landing page define a linha visual. Os posts e o vídeo herdam dela, para que tudo pareça a mesma campanha.

## Linha editorial (proposta)
**Ideia central: 2027 é o ano do próximo passo.** A landing page já diz "Dê o próximo passo para se tornar Técnico Superior de Segurança no Trabalho". A campanha pega nessa frase e liga-a à virada do ano, o momento em que as pessoas decidem o que querem mudar.

Três pilares, um por momento da campanha:
| Pilar | O que diz | Onde aparece |
|---|---|---|
| Decisão | O ano novo é o momento de decidir o próximo passo profissional | Abertura, vídeo |
| Valor | 540 horas, homologação ACT, e-learning com prática, para quem tem formação superior | Carrosséis, post de credibilidade |
| Oportunidade | 499 €, exclusivo para pronto pagamento, na campanha de Ano Novo | Todas as peças com preço, última semana |

Tom: profissional, credível, claro e próximo, como na Black Friday. Otimista, sem euforia de festas. Português de Portugal.

O que não muda: não prometer emprego, salário ou progressão; não apresentar o curso como totalmente online; homologação só em texto, sem logótipo da ACT; dados comerciais só de `dados-aprovados.md`.

## Linha visual (ponto de partida, a aprovar com a landing page)
- Clara, não escura. O fundo escuro era da Black Friday.
- Azul da Conclusão como cor principal: #2d9de1, o azul do logótipo e da loja online. A paleta oficial continua por receber.
- Logótipo positivo (letras cinzentas, ponto azul) sobre fundo claro.
- Os templates e a grelha do Studio Posts (cabeçalho com logótipo, corpo, rodapé, área segura dos Stories) continuam. Muda a pele, não a estrutura.

## Estrutura proposta
Campanha enxuta: no máximo 8 posts e 1 vídeo.

| Formato | Quantidade | Imagens ou vídeos |
|---|---|---|
| Feed estático (1080 × 1350) | 4 | 4 imagens |
| Carrossel (1080 × 1350) | 2 (5 a 7 slides cada) | 10 a 14 imagens |
| Story (1080 × 1920) | 2 (1 ecrã cada) | 2 imagens |
| Vídeo de chamada (1080 × 1920, cerca de 1 minuto) | 1 | 1 vídeo |

Fases (ids do manifesto): `fecho-do-ano` → `ano-novo` → `consideracao` → `ultima-semana`.

## Para quarta-feira, 16/12
Prazo dado pelo usuário em 2026-12-14 (segunda). Só o que abre a campanha precisa estar pronto nesse dia:
1. Landing page repaginada e no ar.
2. Linha visual registada em `campanha.md` e `campanha.css`, para o designer seguir.
3. Post 01 e Story s01.

O vídeo e as outras publicações entram nas semanas seguintes.

## Publicações (proposta)
Títulos de trabalho. A copy de cada peça (texto da arte, legenda e CTA) está no `briefing.md` da publicação, como proposta a aprovar.

| Id | Data | Formato | Fase | Título de trabalho | Base na Black Friday | Dados |
|---|---|---|---|---|---|---|
| 01-abertura | 16/12 qua | Feed | fecho-do-ano | Abertura: 2027, o ano do próximo passo, com a oferta | nova | preço, condição, fim, requisito |
| s01-abertura | 16/12 qua | Story | fecho-do-ano | Abertura, com autocolante de link para a landing page | nova | preço, condição, fim |
| V1 | 21/12 seg (a confirmar) | Vídeo (Reel) | fecho-do-ano | Vídeo de chamada da campanha | novo | preço, condição, fim, requisito, duração, homologação |
| 02-tudo-sobre-o-curso | 29/12 ter | Carrossel 7 | fecho-do-ano | Tudo sobre o curso TSST | 05-antes-de-se-inscrever | requisito, regime, duração, conteúdos, homologação |
| 03-2027-comecou | 04/01 seg | Feed | ano-novo | 2027 começou: é hora do próximo passo | nova | preço, condição, fim, requisito |
| 04-duvidas | 14/01 qui | Carrossel 5 | consideracao | Dúvidas antes da inscrição? | 09-duvidas e 06-para-si | preço, condição, requisito, duração, fim |
| 05-ultima-semana | 25/01 seg | Feed | ultima-semana | Última semana | nova | preço, condição, fim, requisito |
| 06-ultimo-dia | 31/01 dom | Feed | ultima-semana | Último dia: 499 € | 10-ultimo-dia | preço, condição, fim, requisito |
| s02-ultimo-dia | 31/01 dom | Story | ultima-semana | Último dia, com autocolante de link para a landing page | nova | preço, condição, fim |

### Vídeo
Um vídeo de chamada com cerca de 1 minuto, vertical, para Reels. O briefing está em `video/briefing.md`. A data depende do prazo de produção do designer.

## Inconsistências e pendências encontradas
**Bloqueiam a aprovação das peças (não o design)**
1. **Datas.** O usuário indicou quarta-feira, 16/12/2026, como prazo. Proposta: campanha de 16/12/2026 a 31/01/2027. Falta confirmar que 16/12 é o dia de entrada no ar e que 31/01 é o último dia. Desde 2026-12-15 a data de fim não é comunicada na landing page nem nas peças; continua a ser precisa para marcar os posts 05, 06 e s02. → `inicio-campanha`, `fim-campanha`
2. **Requisito de acesso.** Três redações em uso: "Licenciatura obrigatória" (peças da Black Friday), "habilitação de nível superior, do bacharelato ao doutoramento" (landing page) e "Licenciatura/Bacharelato" (página oficial, consultada em 2026-12-14). A copy usa a da landing page. Confirmar. → `requisito-acesso`
3. **Landing page.** Vai ser repaginada (decisão de 2026-12-14). Falta decidir o endereço: `black-tsst.conclusao.pt` contém "black". → `landing-page`

**Resolvidas em 2026-12-14**
- Preço, condição de pagamento e comparação com o preço habitual: iguais aos da Black Friday (499 €, exclusivo para pronto pagamento, 550 € riscado). → `preco-campanha`, `condicao-pagamento`, `comparacao-precos`

**Definem o trabalho, não bloqueiam o início**
6. **E-mail e WhatsApp.** Estavam no briefing inicial e não entraram na divisão de trabalho de 2026-12-14. Ficam fora deste plano até decisão em contrário.
7. **Paleta oficial.** Só o azul #2d9de1 está confirmado pelo logótipo e pela loja. Cores de apoio e tipografia oficial continuam por receber.

**Menores (registados, sem ação)**
8. Não há informação sobre datas de início do curso ou de turmas. Nenhuma peça fala disso.
9. O orçamento de imagens do manifesto ficou no padrão (US$ 20) porque o sistema não aceita zero. Não há chamadas pagas previstas.

## Alterações em relação ao original
| Data | O quê | Motivo | Aprovado por |
|---|---|---|---|
| 2026-12-14 | Proposta v1 (13 publicações no feed, 4 Reels, 12 Stories, e-mail e WhatsApp) substituída pela v2: 6 publicações no feed, 4 Stories e 1 vídeo de cerca de 1 minuto | Pedido do usuário: poucos posts, poucos Stories, um vídeo de chamada | usuário |
| 2026-12-14 | Posts, Stories e vídeo passam para outro designer da equipa; aqui ficam o planejamento, a linha editorial e a landing page | Divisão de trabalho definida pelo usuário | usuário |
| 2026-12-14 | Linha visual clara, com o azul da Conclusão como cor principal; sem fundo escuro | Pedido do usuário: o escuro era da Black Friday | usuário |
| 2026-12-14 | Landing page: repaginar a existente com a nova linha, mantendo o conteúdo do curso | Pedido do usuário | usuário |
| 2026-12-14 | E-mail e WhatsApp fora do plano, por enquanto | Não entraram na divisão de trabalho; a confirmar | decisão técnica |
| 2026-12-14 | Proposta v3: no máximo 8 posts (6 no feed e 2 Stories) e 1 vídeo; abertura em 16/12 (quarta) com a landing page, o post 01 e o Story s01; sai o post isolado da homologação ACT (o tema fica no carrossel 02) | Pedido do usuário: campanha enxuta, para quarta-feira | usuário |
| 2026-12-14 | Publicações criadas e copy proposta escrita nos `briefing.md`; `GUIA-DO-DESIGNER.md` e secção "Equipe" do `CLAUDE.md` acrescentados | Pedido do usuário: tudo completo nos arquivos para o designer | usuário |
| 2026-12-14 | Copy escrita com valores assumidos enquanto os dados estão pendentes: "Exclusivo para pronto pagamento", fim em 31/01/2027, requisito "habilitação de nível superior", sem 550 € riscado | Não bloquear o designer; os dados continuam `pendente` e travam a aprovação | decisão técnica |
| 2026-12-14 | Preços, valores e condições iguais aos da Black Friday; "Preço habitual: 550 €" entra na arte do 01 e do s01 e nas legendas do 03, 05 e 06 | Confirmação do usuário | usuário |
| 2026-12-15 | A data de fim da campanha sai da landing page e dos textos de todos os posts, Stories e do vídeo; os posts 05, 06 e s02 mantêm "última semana" e "último dia", sem data | Pedido do usuário: "não precisa falar que vai terminar no dia" | usuário |
