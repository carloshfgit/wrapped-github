# Continuar o projeto

Resumo para começar uma nova sessão. Situação em 24/12/2026.
Para rodar o projeto e configurar o login, veja o [README](README.md).

## O que é

**GitHub Wrapped**: retrospectiva do ano no GitHub em formato de stories, inspirada nas retrospectivas de apps de música. O ano vira 365 quadrados, um por dia, e os mesmos quadrados se reorganizam em cada slide: total, calendário, sequência, repositórios, linguagens, horários, colaboração, conquistas e um mascote em pixels. No fim, a pessoa baixa um card para postar.

- Site: https://wrapped-github-eosin.vercel.app (demo e login com GitHub)
- Repositório: `carloshfgit/wrapped-github`, ajustes na branch `dev`; o `main` é o que está no ar
- Vercel: projeto `wrapped-github`, time `carloshfgits-projects`, plano Hobby

## Situação

| Parte | Estado |
|---|---|
| Consultas, cálculo e arquétipos | pronto |
| Stories e demo com três pessoas fictícias | pronto |
| Login com GitHub | no ar, testado com uma conta real em 24/12/2026 |
| Card para baixar (1080×1920 e 1200×630) | pronto, com o endereço do site |
| Conquistas: 8 com níveis e 5 únicas, na tela e no card | no ar desde a 1.2.0 |
| Logo na aba e na tela inicial do iPhone | pronta (`npm run icons`) |
| Publicação | no ar, versão 1.2.0 |
| Deploy automático a cada push | ligado: todo push no `main` vai direto para produção |

## Próximos passos

1. [ ] Testar em um iPhone de verdade: toque, deslize, pausa, cor até o topo, ícone na tela inicial e o botão "Compartilhar" do card (devem chegar a imagem e o link).
2. [ ] Conferir com uma conta real os outros números, além do total: sequência, horários, linguagens, repositórios e conquistas. Ver também se os limites dos níveis estão justos.

## Configuração do site

- **GitHub:** OAuth App "wrapped", em https://github.com/settings/developers
  - Homepage URL: `https://wrapped-github-eosin.vercel.app`
  - Callback URL: `https://wrapped-github-eosin.vercel.app/api/auth/callback/github`
- **Vercel:** `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` e `AUTH_SECRET`, só em Production. Sem as três, o botão de login some e o site mostra só a demo. Mudou alguma? Publique de novo para valer.

Se o domínio mudar, atualize também a URL de callback: ela precisa ser igual à do site. Troque também o endereço em `src/lib/site.ts`, que aparece no card e na mensagem ao compartilhar.

## O que já foi testado e o que falta

- **API real do GitHub.** O login com uma conta real funcionou, e o total de contribuições bateu com o do perfil. Os outros números ainda não foram comparados.
- **Acesso anônimo ao site.** Confirmado: abre sem login na Vercel.
- **Celular de verdade.** Falta testar. Toque, deslize e pausa só foram testados no Chromium, e o botão "Compartilhar" do card não foi testado.

## Decisões que valem manter

- **Privacidade.** Escopo `read:user`. Nomes de repositórios privados nunca chegam aos slides; aparece só a contagem, se a pessoa a deixa visível no perfil. O servidor não armazena dados.
- **Token.** Fica só no cookie criptografado. Não copiar para a sessão do Auth.js, que o navegador consegue ler (ver `src/auth.ts`).
- **Card em canvas, no navegador,** e não com `next/og`, que não aceita fonte variável.
- **Cores das linguagens próprias.** No GitHub, Python e TypeScript têm quase o mesmo azul.
- **Um quadrado por dia.** Toda função `picture(w, h)` devolve exatamente um quadrado por dia do ano, inclusive em ano bissexto. Os testes cobram isso.
- **Nada de gráfico decorativo.** Se parece um gráfico, mostra dados reais.
- **Frase do arquétipo sem "você",** porque o card é lido por outras pessoas.
- **Conquistas.** Limites em `src/lib/stats/achievements.ts`; nomes, cores e ícones em `src/story/badges.ts`. O primeiro nível é baixo de propósito, e as únicas têm lugar reservado, para não premiar só volume. Os níveis são Byte, Kilobyte, Megabyte, Gigabyte e Terabyte, escritos numa etiqueta. No card, os ícones usam a cor do texto.
- **Conquistas e repositórios privados.** O GitHub só informa a contagem por dia, então commits, pull requests, revisões, issues, repositórios e linguagens contam só o que é público. A tela avisa.
- **Slides sem dados somem,** e quem teve um ano parado recebe textos gentis, não zeros.
- **Janeiro** ainda mostra o ano anterior (`src/lib/retro.ts`).
- **Marca.** O nome é "GitHub Wrapped", escolhido em 24/12/2026. Sem logo do Spotify nem do GitHub, e com o aviso de projeto independente na página inicial.
- **Logo.** O rosto de um gatinho, em referência ao GitHub, mas sem imitar o Octocat, que é marca registrada. Não usar a coruja como logo: ela lembra o Duolingo. Como mascote, ela continua, inclusive na página inicial e na imagem do link (`src/app/opengraph-image.png`).
- **Licença.** MIT.
- **Textos** em português do Brasil, sem gênero presumido.

## Limites conhecidos

- Horários: até 500 commits em cada um dos 20 repositórios mais ativos, e só da branch principal.
- Linguagem: é a principal do repositório, não a que a pessoa escreveu.
- O Auth.js está na versão 5 beta (`next-auth@5.0.0-beta.32`).

## Ideias para depois

Link público da retrospectiva (exige banco de dados), comparação com o ano anterior, repositórios privados via GitHub App somente leitura, versão em inglês, música e versão para times.

## Para quem for trabalhar aqui

- Para lançar uma versão: `npm version X.Y.Z --no-git-tag-version` na `dev`, leve ao `main` e crie a release com a tag `vX.Y.Z`. As telas do README ficam em `docs/telas.png`.
- Antes de salvar: `npm test`, `npm run typecheck` e `npm run build`.
- `npm run preview` gera a demo num arquivo só, útil para ver o visual sem servidor.
- Numa nova sessão na nuvem, é preciso rodar `npm install`. Trabalhe na `dev`; para publicar, leve as mudanças ao `main`. A CLI da Vercel é opcional: `npm i -g vercel`, `vercel login` e `vercel link --scope carloshfgits-projects --project wrapped-github`.
- Chaves nunca vão para o repositório, que é público, nem para o chat.

## Mensagem para abrir a próxima sessão

> Leia o `CONTINUAR.md` do repositório `carloshfgit/wrapped-github` e continue pelos próximos passos. Já fiz os itens: (liste aqui).
