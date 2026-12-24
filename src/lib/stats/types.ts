export interface DayStat {
  /** AAAA-MM-DD */
  date: string;
  count: number;
  /** 0 a 4; null quando o dia ainda não chegou. */
  level: 0 | 1 | 2 | 3 | 4 | null;
}

export type ArchetypeId =
  | "coruja"
  | "madrugada"
  | "maratona"
  | "lince"
  | "poliglota"
  | "nomade"
  | "construcao"
  | "broto";

export interface Archetype {
  id: ArchetypeId;
  name: string;
  /** O dado que levou a este resultado. Sem "você": a frase também vai no card, lido por outras pessoas. */
  reason: string;
}

export interface YearStats {
  year: number;
  user: { login: string; name: string; avatarUrl: string | null };
  /** Um item por dia do ano, de 1º de janeiro a 31 de dezembro. */
  days: DayStat[];
  total: number;
  /** Parte do total que veio de repositórios privados. */
  restricted: number;
  activeDays: number;
  bestDay: DayStat | null;
  /** Contribuições por mês, de janeiro a dezembro. */
  months: number[];
  /** 0 = janeiro */
  bestMonth: { month: number; count: number } | null;
  streak: { length: number; start: string; end: string } | null;
  repos: { name: string; owner: string; commits: number }[];
  repoCount: number;
  languages: { name: string; commits: number; share: number }[];
  hours: {
    /** 24 posições, no fuso escolhido. */
    counts: number[];
    peak: number;
    sample: number;
  } | null;
  collaboration: { pullRequests: number; reviews: number; issues: number };
  popularPullRequest: { title: string; repo: string; comments: number } | null;
  archetype: Archetype;
}
