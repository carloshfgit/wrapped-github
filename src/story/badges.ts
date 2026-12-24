import type { Achievement, AchievementId } from "@/lib/stats/types";
import * as f from "./format";

const LEVELS = ["Byte", "Kilobyte", "Megabyte", "Gigabyte", "Terabyte"];

/** O nome do nível; null nas conquistas únicas, que não têm nível. */
export const levelName = (level: number | null): string | null => (level === null ? null : LEVELS[level - 1]!);

interface Badge {
  name: string;
  color: string;
  icon: string[];
  detail: (value: number) => string;
  /** O que falta para o próximo nível: "revisões" em "faltaram 12 revisões". */
  unit?: [one: string, many: string];
}

const count = (one: string, many: string) => ({ unit: [one, many] as [string, string], detail: (v: number) => f.plural(v, one, many) });

export const BADGES: Record<AchievementId, Badge> = {
  commits: {
    name: "Mão na massa",
    color: "#c70f2b",
    icon: [".........", "...###...", "..##.##..", "###...###", "..##.##..", "...###...", "........."],
    ...count("commit", "commits"),
  },
  pullRequests: {
    name: "Abre-alas",
    color: "#1e3bff",
    icon: ["##..#...", "##.#####", "#...#..#", "#......#", "#......#", "##....##", "##....##"],
    ...count("pull request", "pull requests"),
  },
  reviews: {
    name: "Olho vivo",
    color: "#0c3b2e",
    icon: ["..#####..", ".#.....#.", "#..###..#", "#..###..#", "#..###..#", ".#.....#.", "..#####.."],
    ...count("revisão", "revisões"),
  },
  issues: {
    name: "Caça-bugs",
    color: "#8a1c5c",
    icon: [".#...#.", "..###..", "#.###.#", ".#####.", "#.###.#", ".#####.", "#.###.#"],
    ...count("issue", "issues"),
  },
  presenca: {
    name: "Presença",
    color: "#1e3bff",
    icon: ["#######", "#######", "#.....#", "#.#.#.#", "#.....#", "#.#.#.#", "#######"],
    ...count("dia ativo", "dias ativos"),
  },
  sequencia: {
    name: "Fogo aceso",
    color: "#c92d08",
    icon: ["...#...", "..##...", ".###.#.", ".######", "###.###", "##...##", ".##.##."],
    ...count("dia seguido", "dias seguidos"),
  },
  repositorios: {
    name: "Andarilho",
    color: "#0c3b2e",
    icon: ["..###..", ".#####.", ".##.##.", ".#####.", "..###..", "...#...", "...#..."],
    ...count("repositório", "repositórios"),
  },
  linguagens: {
    name: "Babel",
    color: "#8a1c5c",
    icon: ["...#...", "..###..", "..#.#..", ".#####.", ".#.#.#.", "#######", "#.#.#.#"],
    ...count("linguagem", "linguagens"),
  },
  mesPerfeito: {
    name: "Mês perfeito",
    color: "#c92d08",
    icon: ["...#...", "..###..", "#######", ".#####.", ".#####.", ".##.##.", ".#...#."],
    detail: (month) => `${f.monthName(month)} completo`,
  },
  anoInteiro: {
    name: "Ano inteiro",
    color: "#1c0d14",
    icon: ["..###..", ".#.#.#.", "#..#..#", "#..##.#", "#.....#", ".#...#.", "..###.."],
    detail: () => "os 12 meses ativos",
  },
  voltaPorCima: {
    name: "Volta por cima",
    color: "#0c3b2e",
    icon: ["..#....", ".##....", "######.", ".##...#", "..#...#", "......#", "..####."],
    detail: (days) => `voltou após ${f.number(days)} dias`,
  },
  folgaSagrada: {
    name: "Folga sagrada",
    color: "#1c0d14",
    icon: [".#..#...", "..#..#..", "........", "########", "######.#", "########", ".####..."],
    detail: () => "fim de semana livre",
  },
  diaEpico: {
    name: "Dia épico",
    color: "#c92d08",
    icon: ["....##.", "...##..", "..##...", ".#####.", "...##..", "..##...", ".##...."],
    detail: (v) => `${f.number(v)} num dia só`,
  },
};

const SHOWN = 6;

/** As de nível mais alto, com um terço dos lugares guardado para as únicas. */
export function topAchievements(all: Achievement[], max = SHOWN): Achievement[] {
  const graded = all.filter((a) => a.level !== null);
  const unique = all.filter((a) => a.level === null);
  const room = Math.max(max - graded.length, Math.min(Math.floor(max / 3), unique.length));
  return [...graded.slice(0, max - Math.min(room, unique.length)), ...unique.slice(0, room)];
}

/** O próximo nível que ficou por pouco, se algum passou de 70% do caminho. */
export function nearMiss(all: Achievement[]): string | null {
  const [best] = all
    .filter((a) => a.next !== null && a.value / a.next >= 0.7)
    .sort((a, b) => b.value / b.next! - a.value / a.next!);
  if (!best) return null;
  const badge = BADGES[best.id];
  const missing = best.next! - best.value;
  return `Por pouco: ${missing === 1 ? "faltou" : "faltaram"} ${f.plural(missing, ...badge.unit!)} para ${badge.name} virar ${levelName(best.level! + 1)}.`;
}
