import { describe, expect, it } from "vitest";
import { DEMO_NOW, DEMO_TIME_ZONE, PERSONAS, demoYear } from "@/lib/demo/personas";
import { computeStats } from "@/lib/stats/compute";
import { BADGES, nearMiss, topAchievements } from "@/story/badges";
import { badgesPicture } from "@/story/layouts";
import { buildSlides } from "@/story/slides";
import { rawYear } from "./helpers";

const options = { timeZone: "UTC", now: new Date("2026-12-31T12:00:00Z") };
const find = (...args: Parameters<typeof rawYear>) => computeStats(rawYear(...args), options).achievements;
const ids = (...args: Parameters<typeof rawYear>) => find(...args).map((a) => a.id);
const range = (month: string, from: number, to: number, count = 1) =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [`2026-${month}-${String(from + i).padStart(2, "0")}`, count]));

describe("conquistas", () => {
  it.each(PERSONAS.map((p) => [p.slug, p] as const))("%s ganha pelo menos três", (_, persona) => {
    const { achievements } = computeStats(demoYear(persona), { timeZone: DEMO_TIME_ZONE, now: DEMO_NOW });
    expect(achievements.length).toBeGreaterThanOrEqual(3);
  });

  it("avisa sobre os privados só para quem tem", () => {
    const body = (restricted: number) =>
      buildSlides(computeStats(rawYear({ "2026-05-01": 20 }, { totalCommitContributions: 20, restrictedContributionsCount: restricted }), options))
        .find((s) => s.id === "conquistas")!
        .body.join(" ");
    expect(body(5)).toContain("repositórios privados");
    expect(body(0)).not.toContain("repositórios privados");
  });

  it("um ano vazio não ganha nada", () => expect(find()).toEqual([]));

  it("o nível sobe exatamente no limite", () => {
    const level = (n: number) => find({}, { totalCommitContributions: n }).find((a) => a.id === "commits")?.level;
    expect([9, 10, 249, 250, 1000, 2500, 9999].map(level)).toEqual([undefined, 1, 1, 2, 3, 4, 4]);
  });

  it("mês perfeito exige todos os dias do mês", () => {
    expect(ids(range("02", 1, 28))).toContain("mesPerfeito");
    expect(ids(range("02", 1, 27))).not.toContain("mesPerfeito");
  });

  it("volta por cima só conta a pausa entre dois dias ativos", () => {
    expect(ids({ "2026-06-01": 1 })).not.toContain("voltaPorCima");
    expect(ids({ "2026-03-01": 1, "2026-03-31": 1 })).not.toContain("voltaPorCima");
    expect(find({ "2026-03-01": 1, "2026-04-01": 1 })).toContainEqual({ id: "voltaPorCima", level: null, value: 30, next: null });
  });

  it("dia épico precisa de 5 vezes a média", () => {
    expect(ids({ ...range("05", 1, 19), "2026-05-20": 100 })).toContain("diaEpico");
    expect(ids(range("05", 1, 20, 3))).not.toContain("diaEpico");
  });

  it("ano inteiro precisa dos doze meses", () => {
    const year = Object.fromEntries(Array.from({ length: 12 }, (_, m) => [`2026-${String(m + 1).padStart(2, "0")}-10`, 1]));
    expect(ids(year)).toContain("anoInteiro");
    delete year["2026-07-10"];
    expect(ids(year)).not.toContain("anoInteiro");
  });

  it("mostra no máximo seis e guarda lugar para as únicas", () => {
    const all = find(range("01", 1, 31), {
      totalCommitContributions: 9999,
      totalPullRequestContributions: 999,
      totalPullRequestReviewContributions: 999,
      totalIssueContributions: 999,
    });
    const top = topAchievements(all);
    expect(top.length).toBeLessThanOrEqual(6);
    expect(top.map((a) => a.id)).toContain("mesPerfeito");
    expect(topAchievements(all, 3).filter((a) => a.level === null)).toHaveLength(1);
  });

  it("avisa quando faltou pouco para o próximo nível", () => {
    expect(nearMiss(find({}, { totalPullRequestReviewContributions: 96 }))).toBe(
      "Por pouco: faltaram 4 revisões para Olho vivo subir de nível.",
    );
    expect(nearMiss(find({}, { totalPullRequestReviewContributions: 30 }))).toBeNull();
  });

  it("todo ícone tem 7 linhas iguais de até 9 quadrados, e seis cabem no ano", () => {
    const badges = Object.values(BADGES);
    for (const { icon } of badges) {
      expect(icon).toHaveLength(7);
      expect(new Set(icon.map((row) => row.length)).size).toBe(1);
      expect(icon[0]!.length).toBeLessThanOrEqual(9);
    }
    const heaviest = badges
      .map((b) => ({ ...b, detail: "", level: 4 }))
      .sort((a, b) => b.icon.join("").replaceAll(".", "").length - a.icon.join("").replaceAll(".", "").length)
      .slice(0, 6);
    const drawn = heaviest.reduce((sum, b) => sum + b.icon.join("").replaceAll(".", "").length + 16, 0);
    expect(drawn).toBeLessThanOrEqual(365);
    expect(badgesPicture(340, 480, 365, heaviest, "#000000").cells).toHaveLength(365);
  });
});
