# Guia do designer — Studio Posts

Este repositório é o estúdio onde os posts da Conclusão são feitos por conversa com o Claude Code. Você recebe o plano, os textos e as regras prontos; o seu trabalho é o design das peças.

## Para começar
1. Instale o Node.js 22.12 ou mais recente.
2. Clone o repositório e, dentro da pasta, rode:
   ```bash
   npm install
   npx playwright install chromium
   npm run verify
   ```
3. Abra a pasta no Claude Code. Ele lê o `CLAUDE.md` sozinho e passa a seguir o fluxo do estúdio.
4. Crie uma branch para o seu trabalho (por exemplo `design/ano-novo-2027`). Não trabalhe direto na `main`.

Você não precisa de chave da OpenAI: esta campanha não gera imagens por IA.

## A campanha: Ano Novo 2027
Tudo fica em `marcas/conclusao/campanhas/ano-novo-2027/`.

| Arquivo | O que é |
|---|---|
| `plano-editorial.md` | Calendário, lista de peças, quem faz o quê e pendências |
| `campanha.md` | Estratégia, mensagem central e linha visual |
| `campanha.css` | Cores e tokens da campanha |
| `dados-aprovados.md` | Únicos preços, prazos e condições que podem aparecer nas peças |
| `pecas/feed/<id>/briefing.md` | Texto da arte, legenda, CTA e direção visual de cada post |
| `pecas/stories/<id>/briefing.md` | O mesmo, para cada Story |
| `video/briefing.md` | Briefing do vídeo de chamada |
| `vitrine.json` | Perfil, títulos e aviso da vitrine que o cliente vê |

## O que fazer, por ordem
1. **Post `01-abertura` e Story `s01-abertura`**: abrem a campanha na quarta-feira, 16/12. O post 01 é a peça-piloto: define o padrão das outras.
2. **Vídeo de chamada**: comece pelo roteiro com a copy final e mande para aprovação antes de animar.
3. **Restantes peças**, pela data: `02-tudo-sobre-o-curso` (29/12), `03-2027-comecou` (04/01), `04-duvidas` (14/01), `05-ultima-semana` (25/01), `06-ultimo-dia` e `s02-ultimo-dia` (31/01).

Para cada peça, peça ao Claude, por exemplo: "Monte o layout do post 01-abertura da campanha Ano Novo 2027 da Conclusão e gere a prévia". Ele edita `layout/index.html` e `layout/style.css`, roda a prévia e mostra o resultado.

## A vitrine: como o cliente vê os posts
A vitrine é uma página que mostra a campanha em mockups do Instagram (perfil, feed, carrosséis e Stories), por ordem de publicação. É o que o cliente recebe para aprovar.

1. Gere as prévias: `npm run previa -- conclusao/ano-novo-2027`.
2. Gere a vitrine: `npm run vitrine -- conclusao/ano-novo-2027`. Ela é criada em `vitrine/conclusao-ano-novo-2027/`, com as imagens das prévias e as legendas dos briefings.
3. Abra `vitrine/conclusao-ano-novo-2027/index.html` no navegador para conferir.
4. Faça commit da pasta da vitrine junto com as peças. A publicação num endereço para o cliente é feita pelo Rodrigo.

O nome do perfil, os títulos e o aviso da vitrine ficam em `vitrine.json`, na pasta da campanha. A vitrine da Black Friday está em `vitrine/conclusao-black-friday-2026/`, como exemplo.

## A Black Friday como referência
`marcas/conclusao/campanhas/black-friday-2026/` é a campanha anterior do mesmo curso. Use como referência de **estrutura e método**: a grelha, o cabeçalho com logótipo, o progresso dos carrosséis, o bloco do preço, a área segura dos Stories. Os PNGs finais estão em `pecas/**/final/`.

O **visual não se repete**: a Black Friday era escura; o Ano Novo é claro, com o azul da Conclusão como cor principal.

## Regras que não mudam
- **O texto vem do briefing.** O texto da arte tem de ser idêntico ao `briefing.md`. Se achar que um texto deve mudar, proponha ao Rodrigo; não mude sozinho.
- **Dados comerciais só de `dados-aprovados.md`.** Preço, condição, prazo e requisito não se inventam. Enquanto um dado estiver `pendente`, a peça não segue para aprovação.
- **O Rodrigo aprova.** A linha visual, as peças-piloto e cada peça final passam por ele. O Claude não marca nada como `aprovada` sem o ok dele.
- **Imagens:** fotos da Conclusão primeiro; depois as já usadas na Black Friday; depois Pexels ou Unsplash, registando autor, URL e licença.
- **Português de Portugal** em todas as peças.

## Como entregar
1. Faça commits na sua branch e envie para o GitHub.
2. Abra um pull request com as prévias das peças (os PNGs de `previews/` não vão para o Git; anexe as imagens no pull request).
3. O Rodrigo revê, pede ajustes ou aprova. Só depois da aprovação as peças são exportadas.

## O que não está no repositório
- `.env` (chaves): não é necessário para esta campanha.
- `previews/` e `versoes/`: são gerados na sua máquina.
- A landing page: é outro projeto, do Rodrigo. A linha visual dela é registada em `campanha.md` e `campanha.css` para os posts seguirem.
