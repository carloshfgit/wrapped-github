import type { ContributionLevel, OverviewUser, RawYear } from "@/lib/github/types";

/** Tudo aqui é inventado. As pessoas de exemplo existem para testar perfis bem diferentes. */
export interface Persona {
  slug: string;
  name: string;
  login: string;
  summary: string;
  seed: number;
  /** Chance de contribuir em dia útil e no fim de semana. */
  activity: [weekday: number, weekend: number];
  /** Contribuições médias num dia ativo. */
  volume: number;
  /** Sequência garantida: [dia do ano, duração]. */
  streak?: [start: number, length: number];
  /** Peso de cada hora local, de 0h a 23h. */
  hours: number[];
  repos: [owner: string, name: string, language: string | null, share: number][];
  pullRequests: number;
  reviews: number;
  issues: number;
  restricted: number;
  popular?: { title: string; repo: string; comments: number };
}

export const DEMO_NOW = new Date("2026-12-24T15:00:00Z");
export const DEMO_TIME_ZONE = "America/Sao_Paulo";
const DEMO_UTC_OFFSET = 3;

export const PERSONAS: Persona[] = [
  {
    slug: "noite",
    name: "Dani Noturna",
    login: "dani-exemplo",
    summary: "Ano cheio, quase todo depois das 22h",
    seed: 11,
    activity: [0.82, 0.5],
    volume: 9,
    streak: [98, 41],
    hours: [16, 13, 8, 4, 1, 0, 0, 0, 1, 2, 3, 4, 3, 4, 5, 6, 6, 5, 5, 7, 10, 15, 21, 25],
    repos: [
      ["dani-exemplo", "vagalume", "TypeScript", 0.38],
      ["dani-exemplo", "dotfiles", "Shell", 0.18],
      ["coletivo-demo", "farol-api", "Go", 0.16],
      ["dani-exemplo", "caderno-de-rust", "Rust", 0.12],
      ["coletivo-demo", "site", "TypeScript", 0.09],
      ["dani-exemplo", "nvim-config", "Lua", 0.07],
    ],
    pullRequests: 143,
    reviews: 96,
    issues: 38,
    restricted: 212,
    popular: { title: "Trocar o agendador por uma fila persistente", repo: "coletivo-demo/farol-api", comments: 47 },
  },
  {
    slug: "revisao",
    name: "Rafa Revisa",
    login: "rafa-exemplo",
    summary: "Mais código revisado do que escrito",
    seed: 29,
    activity: [0.7, 0.06],
    volume: 5,
    hours: [0, 0, 0, 0, 0, 0, 1, 4, 11, 19, 22, 16, 6, 9, 17, 18, 13, 7, 3, 1, 1, 0, 0, 0],
    repos: [
      ["equipe-demo", "plataforma", "Python", 0.55],
      ["equipe-demo", "painel", "TypeScript", 0.3],
      ["equipe-demo", "infra", null, 0.15],
    ],
    pullRequests: 61,
    reviews: 412,
    issues: 84,
    restricted: 0,
    popular: { title: "Dividir o monólito: módulo de cobrança", repo: "equipe-demo/plataforma", comments: 83 },
  },
  {
    slug: "calmaria",
    name: "Gabi Calma",
    login: "gabi-exemplo",
    summary: "Um ano com pouquíssimos commits",
    seed: 5,
    activity: [0.035, 0.02],
    volume: 1.4,
    hours: [0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 1, 0, 0, 2, 3, 2, 1, 1, 3, 2, 0, 0, 0],
    repos: [["gabi-exemplo", "meu-site", "CSS", 1]],
    pullRequests: 0,
    reviews: 0,
    issues: 0,
    restricted: 0,
  },
];

export function findPersona(slug: string): Persona | undefined {
  return PERSONAS.find((p) => p.slug === slug);
}

/** Gerador determinístico (mulberry32): a demo é sempre igual. */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function levelOf(count: number, max: number): ContributionLevel {
  if (count === 0) return "NONE";
  const q = count / max;
  if (q <= 0.25) return "FIRST_QUARTILE";
  if (q <= 0.5) return "SECOND_QUARTILE";
  if (q <= 0.75) return "THIRD_QUARTILE";
  return "FOURTH_QUARTILE";
}

export function demoYear(persona: Persona): RawYear {
  const year = 2026;
  const rand = random(persona.seed);
  const today = DEMO_NOW.toISOString().slice(0, 10);

  const days: { date: string; count: number }[] = [];
  for (let i = 0; i < 365; i++) {
    const at = new Date(Date.UTC(year, 0, 1 + i));
    const date = at.toISOString().slice(0, 10);
    if (date > today) break;
    const weekend = at.getUTCDay() === 0 || at.getUTCDay() === 6;
    const [weekday, saturday] = persona.activity;
    // Uma onda lenta dá ao ano meses fortes e fracos.
    const season = 1 + 0.35 * Math.sin((i / 365) * Math.PI * 4 + persona.seed);
    const inStreak =
      persona.streak && i >= persona.streak[0] && i < persona.streak[0] + persona.streak[1];
    const isActive = rand() < (weekend ? saturday : weekday) * Math.min(1, season);
    const size = Math.max(1, Math.round(persona.volume * season * (0.25 + rand() * rand() * 3)));
    const atEdge =
      persona.streak && (i === persona.streak[0] - 1 || i === persona.streak[0] + persona.streak[1]);
    days.push({ date, count: atEdge ? 0 : inStreak || isActive ? size : 0 });
  }

  const total = days.reduce((sum, d) => sum + d.count, 0);
  const max = Math.max(1, ...days.map((d) => d.count));
  const commits = Math.max(
    1,
    total - persona.pullRequests - persona.reviews - persona.issues - persona.restricted,
  );

  const hourTotal = persona.hours.reduce((sum, h) => sum + h, 0);
  const pickHour = () => {
    let r = rand() * hourTotal;
    for (let h = 0; h < 24; h++) {
      r -= persona.hours[h]!;
      if (r < 0) return h;
    }
    return 23;
  };
  const commitDates = Array.from({ length: Math.min(commits, 1500) }, () => {
    const day = days[Math.floor(rand() * (days.length - 1))]!;
    const [y, m, d] = day.date.split("-").map(Number) as [number, number, number];
    return new Date(
      Date.UTC(y, m - 1, d, pickHour() + DEMO_UTC_OFFSET, Math.floor(rand() * 60)),
    ).toISOString();
  });

  const user: OverviewUser = {
    id: `demo-${persona.slug}`,
    login: persona.login,
    name: persona.name,
    avatarUrl: "",
    contributionsCollection: {
      totalCommitContributions: commits,
      totalPullRequestContributions: persona.pullRequests,
      totalPullRequestReviewContributions: persona.reviews,
      totalIssueContributions: persona.issues,
      restrictedContributionsCount: persona.restricted,
      contributionCalendar: {
        totalContributions: total,
        weeks: [
          {
            contributionDays: days.map((d) => ({
              date: d.date,
              contributionCount: d.count,
              contributionLevel: levelOf(d.count, max),
            })),
          },
        ],
      },
      commitContributionsByRepository: persona.repos.map(([owner, name, language, share]) => ({
        contributions: { totalCount: Math.max(1, Math.round(commits * share)) },
        repository: {
          name,
          nameWithOwner: `${owner}/${name}`,
          isPrivate: false,
          owner: { login: owner },
          primaryLanguage: language ? { name: language } : null,
        },
      })),
      popularPullRequestContribution: persona.popular
        ? {
            pullRequest: {
              title: persona.popular.title,
              url: `https://github.com/${persona.popular.repo}`,
              comments: { totalCount: persona.popular.comments },
              repository: { nameWithOwner: persona.popular.repo, isPrivate: false },
            },
          }
        : null,
    },
  };

  return { year, user, commitDates };
}
