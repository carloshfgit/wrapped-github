# Continuar o projeto

Resumo para começar uma nova sessão. Situação em 24/12/2026.
Para rodar o projeto e configurar o login, veja o [README](README.md).

## O que é

**GitHub Wrapped**: retrospectiva do ano no GitHub em formato de stories, inspirada nas retrospectivas de apps de música. O ano vira 365 quadrados, um por dia, e os mesmos quadrados se reorganizam em cada slide: total, calendário, sequência, repositórios, linguagens, horários, colaboração e um mascote em pixels. No fim, a pessoa baixa um card para postar.

- Site: https://wrapped-github-eosin.vercel.app (hoje, só a demo)
- Repositório: `carloshfgit/wrapped-github`, branch `main`, sem pull requests por enquanto
- Vercel: projeto `wrapped-github`, time `carloshfgits-projects`, plano Hobby

## Situação

| Parte | Estado |
|---|---|
| Consultas, cálculo e arquétipos | pronto |
| Stories e demo com três pessoas fictícias | pronto |
| Login com GitHub | código pronto, **desligado no site** até as variáveis serem salvas |
| Card para baixar (1080×1920 e 1200×630) | pronto |
| Publicação | primeiro deploy feito pela CLI |
| Deploy automático a cada push | **não ligado** |

## Próximos passos

1. [ ] Instalar o app da Vercel no GitHub (https://github.com/apps/vercel), só para este repositório, e rodar `vercel git connect`. Até lá, um push **não** atualiza o site.
2. [ ] Criar o OAuth App em https://github.com/settings/developers
   - Homepage URL: `https://wrapped-github-eosin.vercel.app`
   - Callback URL: `https://wrapped-github-eosin.vercel.app/api/auth/callback/github`
3. [ ] Salvar na Vercel, em Production: `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` e `AUTH_SECRET` (gerar com `openssl rand -base64 33`). As três são necessárias para o botão de login aparecer.
4. [ ] Publicar de novo (`vercel deploy --prod`) e conferir o botão "Entrar com GitHub".
5. [ ] Entrar com uma conta real e comparar os números com o perfil no GitHub.

Se o domínio mudar, atualize também a URL de callback: ela precisa ser igual à do site.

## O que ainda não foi testado

- **API real do GitHub.** As consultas são validadas contra o schema oficial, e o login foi testado de ponta a ponta com um GitHub simulado, mas nunca com uma conta de verdade. Esse script de simulação não está no repositório.
- **Celular de verdade.** Toque, deslize e pausa só foram testados no Chromium. O botão "Compartilhar" do card não foi testado.
- **Acesso anônimo ao site.** Pela configuração é público; confira em uma janela anônima.

## Decisões que valem manter

- **Privacidade.** Escopo `read:user`. Nomes de repositórios privados nunca chegam aos slides; aparece só a contagem, se a pessoa a deixa visível no perfil. O servidor não armazena dados.
- **Token.** Fica só no cookie criptografado. Não copiar para a sessão do Auth.js, que o navegador consegue ler (ver `src/auth.ts`).
- **Card em canvas, no navegador,** e não com `next/og`, que não aceita fonte variável.
- **Cores das linguagens próprias.** No GitHub, Python e TypeScript têm quase o mesmo azul.
- **Um quadrado por dia.** Toda função `picture(w, h)` devolve exatamente um quadrado por dia do ano, inclusive em ano bissexto. Os testes cobram isso.
- **Nada de gráfico decorativo.** Se parece um gráfico, mostra dados reais.
- **Frase do arquétipo sem "você",** porque o card é lido por outras pessoas.
- **Slides sem dados somem,** e quem teve um ano parado recebe textos gentis, não zeros.
- **Janeiro** ainda mostra o ano anterior (`src/lib/retro.ts`).
- **Marca.** O nome é "GitHub Wrapped", escolhido em 24/12/2026. Sem logo do Spotify nem do GitHub, e com o aviso de projeto independente na página inicial.
- **Textos** em português do Brasil, sem gênero presumido.

## Limites conhecidos

- Horários: até 500 commits em cada um dos 20 repositórios mais ativos, e só da branch principal.
- Linguagem: é a principal do repositório, não a que a pessoa escreveu.
- O Auth.js está na versão 5 beta (`next-auth@5.0.0-beta.32`).

## Ideias para depois

Link público da retrospectiva (exige banco de dados), comparação com o ano anterior, repositórios privados via GitHub App somente leitura, versão em inglês, música e versão para times.

## Para quem for trabalhar aqui

- Antes de salvar: `npm test`, `npm run typecheck` e `npm run build`.
- `npm run preview` gera a demo num arquivo só, útil para ver o visual sem servidor.
- Numa nova sessão na nuvem, é preciso rodar `npm install`, instalar a CLI (`npm i -g vercel`) e fazer `vercel login` de novo. Depois: `vercel link --scope carloshfgits-projects --project wrapped-github`.
- Chaves nunca vão para o repositório, que é público, nem para o chat.

## Mensagem para abrir a próxima sessão

> Leia o `CONTINUAR.md` do repositório `carloshfgit/wrapped-github` e continue pelos próximos passos. Já fiz os itens: (liste aqui).
