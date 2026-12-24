# GitHub Wrapped

Retrospectiva do seu ano no GitHub em formato de stories. O ano vira 365 quadrados, um por dia, e os mesmos quadrados se reorganizam em cada slide.

```sh
npm install
npm run dev        # http://localhost:3000
npm test           # cálculo, consultas (contra o schema do GitHub) e desenhos
npm run typecheck
npm run preview    # gera preview/dist/index.html, a demo num arquivo só
npm run icons      # gera a logo da aba e da tela inicial a partir de scripts/icons.mjs
```

## Como funciona

`GitHub (GraphQL)` → `RawYear` → `computeStats` → `YearStats` → `buildSlides` → player

| Pasta | O que tem |
|---|---|
| `src/lib/github` | consultas e cliente da API |
| `src/lib/stats` | cálculo puro das estatísticas e do arquétipo |
| `src/lib/demo` | pessoas fictícias, no mesmo formato que a API devolve |
| `src/story` | texto dos slides, posição dos quadrados e animação |
| `src/story/card.ts` | card desenhado em canvas, no navegador |
| `src/components` | página inicial, player e diálogo do card |
| `src/auth.ts`, `src/app/api` | login (Auth.js) e a rota que monta a retrospectiva |

Para criar um slide, acrescente um item em `src/story/slides.ts`. A função `picture(w, h)` precisa devolver um quadrado por dia do ano.

## Decisões

- Só entram nomes de repositórios públicos. Dos privados aparece apenas a contagem, e só se a pessoa a deixa visível no perfil.
- Horários usam o fuso de quem vê, numa amostra de até 500 commits em cada um dos 20 repositórios mais ativos.
- "Linguagem" é a principal de cada repositório, com peso pelos commits da pessoa.
- Slides sem dados não aparecem.

## Login com GitHub

Sem as variáveis abaixo o site funciona, mas só com a demo.

1. Em GitHub → Settings → Developer settings → OAuth Apps, crie um app com:
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
2. `cp .env.example .env.local` e preencha as três variáveis.
3. `npm run dev`

Um OAuth App tem um só endereço de callback. Para o site publicado, crie um segundo app com `https://SEU-DOMINIO/api/auth/callback/github` e ponha as três variáveis nas configurações do projeto na Vercel, com outro `AUTH_SECRET`.

O escopo pedido é `read:user` (somente leitura do perfil). O token fica num cookie criptografado, inacessível ao JavaScript da página, por até 24 horas. O servidor não armazena dados.

## Situação

- [x] Dados, cálculo e testes
- [x] Stories com modo demo
- [x] Login com GitHub e card para baixar (1080×1920 e 1200×630)
- [x] Publicação

O login foi testado com uma conta real, e o total de contribuições bateu com o do perfil. Falta testar em um celular de verdade.
