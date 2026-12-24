import type { Achievement, GradedId, YearStats } from "./types";

/** O mínimo para cada nível, de 1 a 5. O primeiro é baixo de propósito: um ano calmo também ganha conquistas. */
export const GOALS: Record<GradedId, [number, number, number, number, number]> = {
  commits: [10, 100, 500, 1500, 4000],
  pullRequests: [1, 10, 50, 150, 400],
  reviews: [1, 10, 50, 150, 400],
  issues: [1, 10, 30, 80, 200],
  presenca: [10, 50, 120, 220, 330],
  sequencia: [3, 10, 30, 90, 180],
  repositorios: [2, 5, 10, 20, 40],
  linguagens: [2, 3, 5, 7, 10],
};

const COMEBACK_DAYS = 30;
const WEEKEND_SHARE = 0.05;
const EPIC_TIMES = 5;

type Input = Omit<YearStats, "archetype" | "achievements">;

/** Conquistas do ano: primeiro as de nível mais alto, depois as únicas. */
export function findAchievements(stats: Input): Achievement[] {
  const values: Record<GradedId, number> = {
    commits: stats.commits,
    pullRequests: stats.collaboration.pullRequests,
    reviews: stats.collaboration.reviews,
    issues: stats.collaboration.issues,
    presenca: stats.activeDays,
    sequencia: stats.streak?.length ?? 0,
    repositorios: stats.repoCount,
    linguagens: stats.languages.length,
  };
  const graded = (Object.keys(GOALS) as GradedId[])
    .map((id) => {
      const level = GOALS[id].filter((goal) => values[id] >= goal).length;
      return { id, level, value: values[id], next: GOALS[id][level] ?? null };
    })
    .filter((a) => a.level > 0)
    .sort((a, b) => b.level - a.level || b.value / GOALS[b.id][b.level - 1]! - a.value / GOALS[a.id][a.level - 1]!);
  return [...graded, ...findUnique(stats)];
}

function findUnique({ days, months, total, activeDays, bestDay }: Input): Achievement[] {
  const found: Achievement[] = [];
  const add = (id: Achievement["id"], value: number) => found.push({ id, level: null, value, next: null });

  const perfect = months.findIndex((_, m) =>
    days.filter((d) => Number(d.date.slice(5, 7)) === m + 1).every((d) => d.count > 0),
  );
  if (perfect >= 0) add("mesPerfeito", perfect);

  // Só conta a pausa entre dois dias ativos: o começo do ano e os dias que ainda não chegaram não são volta.
  let gap = 0;
  let longest = 0;
  let started = false;
  for (const day of days) {
    if (day.count === 0) {
      gap++;
      continue;
    }
    if (started) longest = Math.max(longest, gap);
    started = true;
    gap = 0;
  }
  if (longest >= COMEBACK_DAYS) add("voltaPorCima", longest);

  if (bestDay && activeDays >= 10 && bestDay.count >= (total / activeDays) * EPIC_TIMES) add("diaEpico", bestDay.count);

  const weekend = days.filter((d) => [0, 6].includes(new Date(`${d.date}T00:00:00Z`).getUTCDay()));
  const share = weekend.reduce((sum, d) => sum + d.count, 0) / Math.max(1, total);
  if (activeDays >= 50 && share <= WEEKEND_SHARE) add("folgaSagrada", share);

  if (months.every((count) => count > 0)) add("anoInteiro", 12);
  return found;
}
