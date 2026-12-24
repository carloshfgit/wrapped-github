# Ano em Quadrados

Retrospectiva do seu ano no GitHub em formato de stories. O ano vira 365 quadrados, um por dia, e os mesmos quadrados se reorganizam em cada slide.

```sh
npm install
npm run dev        # http://localhost:3000
npm test           # cálculo, consultas (contra o schema do GitHub) e desenhos
npm run typecheck
npm run preview    # gera preview/dist/index.html, a demo num arquivo só
```

## Como funciona

`GitHub (GraphQL)` → `RawYear` → `computeStats` → `YearStats` → `buildSlides` → player

| Pasta | O que tem |
|---|---|
| `src/lib/github` | consultas e cliente da API |
| `src/lib/stats` | cálculo puro das estatísticas e do arquétipo |
| `src/lib/demo` | pessoas fictícias, no mesmo formato que a API devolve |
| `src/story` | texto dos slides, posição dos quadrados e animação |
| `src/components` | página inicial e player |

Para criar um slide, acrescente um item em `src/story/slides.ts`. A função `picture(w, h)` precisa devolver um quadrado por dia do ano.

## Decisões

- Só entram nomes de repositórios públicos. Dos privados aparece apenas a contagem, e só se a pessoa a deixa visível no perfil.
- Horários usam o fuso de quem vê, numa amostra de até 500 commits em cada um dos 20 repositórios mais ativos.
- "Linguagem" é a principal de cada repositório, com peso pelos commits da pessoa.
- Slides sem dados não aparecem.

## Situação

- [x] Dados, cálculo e testes
- [x] Stories com modo demo
- [ ] Login com GitHub, card para baixar e publicação

`fetchYear` ainda não foi executado contra a API real, porque isso depende do login.
