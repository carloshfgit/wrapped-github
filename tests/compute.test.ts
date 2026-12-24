import { describe, expect, it } from "vitest";
import { DEMO_NOW, DEMO_TIME_ZONE, PERSONAS, demoYear } from "@/lib/demo/personas";
import { computeStats } from "@/lib/stats/compute";
import { rawYear, repo } from "./helpers";

const end = { timeZone: "UTC", now: new Date("2027-01-10T00:00:00Z") };
const span = (month: string, from: number, length: number, count = 1) =>
  Object.fromEntries(
    Array.from({ length }, (_, i) => [`2026-${month}-${String(from + i).padStart(2, "0")}`, count]),
  );

describe("computeStats", () => {
  it("cobre todos os dias do ano, inclusive em ano bissexto", () => {
    expect(computeStats(rawYear(), end).days).toHaveLength(365);
    expect(computeStats(rawYear({}, { year: 2024 }), end).days).toHaveLength(366);
  });

  it("soma as contribuições de cada mês", () => {
    const s = computeStats(rawYear({ ...span("01", 5, 3, 2), "2026-12-31": 4 }), end);
    expect(s.months).toEqual([6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4]);
    expect(s.bestMonth).toEqual({ month: 0, count: 6 });
  });

  it("um ano vazio não quebra e não inventa destaques", () => {
    const s = computeStats(rawYear(), end);
    expect(s).toMatchObject({ total: 0, activeDays: 0, bestDay: null, bestMonth: null, streak: null, hours: null });
    expect(s.archetype.id).toBe("broto");
  });

  it("ignora dias de outros anos que vêm nas semanas da borda", () => {
    const s = computeStats(rawYear({ "2025-12-31": 50, "2026-01-01": 2 }), end);
    expect(s.activeDays).toBe(1);
    expect(s.bestDay).toMatchObject({ date: "2026-01-01", count: 2 });
  });

  it("acha a maior sequência, mesmo atravessando meses", () => {
    const s = computeStats(rawYear({ ...span("01", 5, 3), ...span("03", 30, 2), ...span("04", 1, 4) }), end);
    expect(s.streak).toEqual({ length: 6, start: "2026-03-30", end: "2026-04-04" });
  });

  it("marca o futuro como dia que ainda não chegou, no fuso da pessoa", () => {
    const now = new Date("2026-12-24T02:00:00Z"); // ainda dia 23 em São Paulo
    const s = computeStats(rawYear(), { timeZone: "America/Sao_Paulo", now });
    expect(s.days.find((d) => d.level === null)?.date).toBe("2026-12-24");
  });

  it("converte os horários para o fuso pedido", () => {
    const raw = rawYear({}, { commitDates: ["2026-06-01T02:30:00Z", "2026-06-02T02:10:00Z", "2026-06-02T15:00:00Z"] });
    expect(computeStats(raw, { ...end, timeZone: "America/Sao_Paulo" }).hours).toMatchObject({ peak: 23, sample: 3 });
    expect(computeStats(raw, end).hours?.peak).toBe(2);
    expect(computeStats(rawYear({}, { commitDates: ["2026-06-01T00:10:00Z"] }), end).hours?.peak).toBe(0);
  });

  it("não expõe nada de repositório privado", () => {
    const raw = rawYear({}, {
      commitContributionsByRepository: [repo("segredo", 900, "COBOL", true), repo("aberto", 3, "Go")],
      popularPullRequestContribution: {
        pullRequest: { title: "segredo", url: "", comments: { totalCount: 9 }, repository: { nameWithOwner: "x/segredo", isPrivate: true } },
      },
    });
    const s = computeStats(raw, end);
    expect(JSON.stringify(s)).not.toMatch(/segredo|COBOL/);
    expect(s.repoCount).toBe(1);
  });

  it("soma linguagens por commits e as partes fecham em 100%", () => {
    const raw = rawYear({}, {
      commitContributionsByRepository: [repo("a", 10, "Go"), repo("b", 30, "Rust"), repo("c", 25, "Go"), repo("d", 5)],
    });
    const { languages } = computeStats(raw, end);
    expect(languages.map((l) => [l.name, l.commits])).toEqual([["Go", 35], ["Rust", 30]]);
    expect(languages.reduce((sum, l) => sum + l.share, 0)).toBeCloseTo(1);
  });
});

describe("arquétipos", () => {
  const busy = { ...span("02", 1, 20, 5) };
  it("quem revisa muito mais do que abre vira lince", () => {
    const s = computeStats(rawYear(busy, { totalPullRequestReviewContributions: 200, totalPullRequestContributions: 20 }), end);
    expect(s.archetype.id).toBe("lince");
  });
  it("sem nada fora da curva, fica mão na massa", () => {
    expect(computeStats(rawYear(busy), end).archetype.id).toBe("construcao");
  });
  it("poucos commits à noite não bastam para virar coruja", () => {
    const s = computeStats(rawYear(busy, { commitDates: Array(10).fill("2026-05-01T23:00:00Z") }), end);
    expect(s.archetype.id).toBe("construcao");
  });
  it.each([["noite", "coruja"], ["revisao", "lince"], ["calmaria", "broto"]])("persona %s → %s", (slug, id) => {
    const persona = PERSONAS.find((p) => p.slug === slug)!;
    const s = computeStats(demoYear(persona), { timeZone: DEMO_TIME_ZONE, now: DEMO_NOW });
    expect(s.archetype.id).toBe(id);
    const c = s.collaboration;
    expect(s.total).toBeGreaterThanOrEqual(c.pullRequests + c.reviews + c.issues + s.restricted);
  });
});
