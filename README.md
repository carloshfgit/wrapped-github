<img src="src/app/apple-icon.png" width="88" alt="Logo: o rosto de um gatinho em pixels">

# GitHub Wrapped

**Seu ano no GitHub, quadrado por quadrado.**

O ano vira 365 quadrados, um por dia. A cada tela eles se reorganizam para mostrar seus commits, sua melhor sequência, seu horário e o mascote que combina com o seu ano.

### [Ver a minha retrospectiva →](https://wrapped-github-eosin.vercel.app)

Não quer entrar com a sua conta? O site tem três pessoas de exemplo para você conhecer antes.

![Quatro telas da retrospectiva: total de contribuições, calendário do ano, conquistas com níveis e o mascote Coruja de plantão](docs/telas.png)

<sub>As telas usam uma pessoa e números inventados.</sub>

## O que você vai ver

- **Seu total** de contribuições e em quantos dias elas aconteceram
- **Seu calendário,** com o mês mais forte e o dia recorde
- **Sua maior sequência** de dias seguidos
- **Seus repositórios** e **suas linguagens** do ano
- **Seu horário:** de manhã cedo, à tarde ou de madrugada?
- **Suas conversas:** pull requests, revisões e issues
- **Suas conquistas,** entre 13 possíveis: oito sobem de nível, de Byte a Terabyte, e cinco são únicas, como "Mês perfeito" e "Volta por cima"
- **Seu mascote,** entre oito possíveis, escolhido pelo jeito como você programou

No fim, dá para baixar ou compartilhar um card com o mascote e as suas três principais conquistas, no formato de stories ou de post.

## Como usar

1. Abra o [site](https://wrapped-github-eosin.vercel.app) e toque em **Entrar com GitHub**.
2. Toque para avançar, segure para pausar ou deslize para voltar. No computador, use as setas do teclado.
3. Na última tela, toque em **Criar card**.

No iPhone, abra o site no Safari e use **Compartilhar → Adicionar à Tela de Início** para ter o gatinho entre os seus aplicativos.

## Sua privacidade

- O login pede só a leitura do seu perfil. O site não acessa código privado e não consegue alterar nada na sua conta.
- Nomes de repositórios privados nunca aparecem. A quantidade de contribuições privadas só entra se você já a deixa visível no seu perfil.
- O servidor não armazena os seus dados. O acesso fica num cookie criptografado no seu navegador, por até 24 horas.
- Para remover o acesso quando quiser, vá em [GitHub → Settings → Applications](https://github.com/settings/applications).

## Perguntas comuns

**Por que o horário não considera todos os meus commits?**
Ele usa uma amostra de até 500 commits em cada um dos seus 20 repositórios mais ativos, sempre da branch principal.

**Por que apareceu uma linguagem que eu quase não uso?**
Conta a linguagem principal de cada repositório, e não a de cada arquivo que você escreveu.

**Trabalho em repositórios privados. Por que meus níveis estão baixos?**
O GitHub só informa quantas contribuições privadas houve em cada dia, sem dizer se foram commits, revisões ou outra coisa. Por isso, elas contam para os dias ativos e a sequência, mas não para os outros níveis.

**Faltou uma tela para mim. É erro?**
Não. Telas sem dados suficientes não aparecem.

**Estamos em janeiro. Qual ano aparece?**
O ano que acabou de terminar.

Encontrou um problema ou teve uma ideia? [Abra uma issue](https://github.com/carloshfgit/wrapped-github/issues).

---

## Para quem programa

Feito com Next.js, React, Tailwind CSS, Motion e Auth.js. Os desenhos são feitos em canvas, no navegador.

```sh
npm install
npm run dev        # http://localhost:3000, com a demo
npm test           # cálculo, consultas (contra o schema do GitHub) e desenhos
npm run typecheck
npm run build
npm run preview    # gera preview/dist/index.html, a demo num arquivo só
npm run icons      # gera a logo a partir de scripts/icons.mjs
```

### Login com GitHub

Sem as variáveis abaixo, o site funciona só com a demo.

1. Em GitHub → Settings → Developer settings → OAuth Apps, crie um app com:
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
2. Rode `cp .env.example .env.local` e preencha as três variáveis.
3. Rode `npm run dev`.

Um OAuth App tem um só endereço de callback. Para publicar a sua versão, crie um segundo app com `https://SEU-DOMINIO/api/auth/callback/github`, salve as três variáveis na hospedagem, com outro `AUTH_SECRET`, e troque o endereço em `src/lib/site.ts`.

### Como o código se organiza

`GitHub (GraphQL)` → `RawYear` → `computeStats` → `YearStats` → `buildSlides` → player

| Pasta | O que tem |
|---|---|
| `src/lib/github` | consultas e cliente da API |
| `src/lib/stats` | cálculo das estatísticas, das conquistas e do mascote |
| `src/lib/demo` | pessoas fictícias, no mesmo formato que a API devolve |
| `src/story` | texto dos slides, posição dos quadrados, animação e card |
| `src/components` | página inicial, player e janela do card |
| `src/auth.ts`, `src/app/api` | login e a rota que monta a retrospectiva |

Os limites de cada nível estão em `src/lib/stats/achievements.ts`; os nomes e ícones das conquistas, em `src/story/badges.ts`.

Para criar um slide, acrescente um item em `src/story/slides.ts`. A função `picture(w, h)` precisa devolver um quadrado por dia do ano, e os testes cobram isso.

## Licença

[MIT](LICENSE): você pode usar, modificar e distribuir o código, desde que mantenha o aviso de autoria.

---

<sub>Projeto independente, sem vínculo com o GitHub. GitHub é marca registrada da GitHub, Inc.</sub>
