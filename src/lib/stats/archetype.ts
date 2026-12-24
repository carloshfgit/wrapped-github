import type { Archetype, ArchetypeId, YearStats } from "./types";

export const ARCHETYPE_NAMES: Record<ArchetypeId, string> = {
  coruja: "Coruja de plantão",
  madrugada: "Sol nascente",
  maratona: "Chama acesa",
  lince: "Olhos de lince",
  poliglota: "Poliglota",
  nomade: "Alma nômade",
  construcao: "Mão na massa",
  broto: "Broto",
};

const pct = (value: number) => `${Math.round(value * 100)}%`;

type Input = Omit<YearStats, "archetype" | "achievements">;

/**
 * Cada candidato tem uma pontuação relativa ao próprio limiar (1 = atingiu).
 * Vence quem passou mais longe do limiar; sem ninguém acima de 1, fica "construcao".
 */
export function pickArchetype(stats: Input): Archetype {
  const make = (id: ArchetypeId, reason: string): Archetype => ({
    id,
    name: ARCHETYPE_NAMES[id],
    reason,
  });

  if (stats.total < 50) {
    return make(
      "broto",
      stats.total === 0
        ? "Um ano de raízes: o próximo commit é o primeiro."
        : `Poucas contribuições, em ${stats.activeDays} ${stats.activeDays === 1 ? "dia" : "dias"}. É assim que começa.`,
    );
  }

  const candidates: { score: number; archetype: Archetype }[] = [];
  const { hours, collaboration, streak, languages } = stats;

  if (hours && hours.sample >= 30) {
    const share = (list: number[]) =>
      list.reduce((sum, h) => sum + (hours.counts[h] ?? 0), 0) / hours.sample;
    const night = share([22, 23, 0, 1, 2, 3, 4]);
    const early = share([5, 6, 7, 8]);
    candidates.push(
      { score: night / 0.35, archetype: make("coruja", `${pct(night)} dos commits saíram entre 22h e 5h.`) },
      { score: early / 0.3, archetype: make("madrugada", `${pct(early)} dos commits saíram entre 5h e 9h.`) },
    );
  }

  if (streak) {
    candidates.push({
      score: streak.length / 30,
      archetype: make("maratona", `Foram ${streak.length} dias seguidos contribuindo.`),
    });
  }

  if (collaboration.reviews >= 30) {
    candidates.push({
      score: collaboration.reviews / Math.max(1, collaboration.pullRequests) / 1.2,
      archetype: make(
        "lince",
        `Pull requests: ${collaboration.reviews} revisados, ${collaboration.pullRequests} ${collaboration.pullRequests === 1 ? "aberto" : "abertos"}.`,
      ),
    });
  }

  const spoken = languages.filter((l) => l.share >= 0.1).length;
  candidates.push(
    { score: spoken / 4, archetype: make("poliglota", `Um ano dividido entre ${spoken} linguagens principais.`) },
    { score: stats.repoCount / 15, archetype: make("nomade", `Commits em ${stats.repoCount} repositórios diferentes.`) },
  );

  const winner = candidates
    .filter((c) => c.score >= 1)
    .sort((a, b) => b.score - a.score)[0];

  return (
    winner?.archetype ??
    make("construcao", `Contribuições em ${stats.activeDays} ${stats.activeDays === 1 ? "dia" : "dias"} do ano.`)
  );
}
