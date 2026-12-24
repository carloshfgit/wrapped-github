import { describe, expect, it } from "vitest";
import { DEMO_NOW, DEMO_TIME_ZONE, PERSONAS, demoYear } from "@/lib/demo/personas";
import { computeStats } from "@/lib/stats/compute";
import { apportion, identicon, spritePicture } from "@/story/layouts";
import { buildSlides } from "@/story/slides";
import { SPRITES } from "@/story/sprites";
import { rawYear, repo } from "./helpers";

const now = new Date("2027-01-10T00:00:00Z");
const compute = (raw: ReturnType<typeof rawYear>) => computeStats(raw, { timeZone: "UTC", now });

const cases = [
  ...PERSONAS.map((p) => [p.slug, computeStats(demoYear(p), { timeZone: DEMO_TIME_ZONE, now: DEMO_NOW })] as const),
  ["ano vazio", compute(rawYear())] as const,
  ["uma contribuição", compute(rawYear({ "2026-05-02": 1 }, { commitContributionsByRepository: [repo("so-um", 1, "Go")], commitDates: ["2026-05-02T10:00:00Z"] }))] as const,
  ["ano bissexto", compute(rawYear({ "2024-02-29": 12345 }, { year: 2024, totalPullRequestContributions: 1 }))] as const,
];

describe("slides", () => {
  it.each(cases)("%s: todo desenho usa um quadrado por dia e cabe no quadro", (_name, stats) => {
    for (const slide of buildSlides(stats)) {
      for (const [w, h] of [[300, 260], [350, 480], [520, 620]] as const) {
        const { cells, labels } = slide.picture(w, h);
        expect(cells, slide.id).toHaveLength(stats.days.length);
        for (const c of cells) {
          expect([c.x, c.y, c.size].every(Number.isFinite), slide.id).toBe(true);
          if (c.size === 0) continue;
          expect(c.x - c.size / 2, slide.id).toBeGreaterThanOrEqual(-3);
          expect(c.x + c.size / 2, slide.id).toBeLessThanOrEqual(w + 3);
          expect(c.y - c.size / 2, slide.id).toBeGreaterThanOrEqual(-3);
          expect(c.y + c.size / 2, slide.id).toBeLessThanOrEqual(h + 3);
        }
        for (const l of labels) expect(l.y >= 0 && l.y <= h, `${slide.id}: ${l.text}`).toBe(true);
      }
    }
  });

  it("quem teve um ano parado não vê uma sequência de zeros", () => {
    expect(buildSlides(compute(rawYear())).map((s) => s.id)).toEqual(["capa", "arquetipo"]);
    const calm = cases.find(([name]) => name === "calmaria")![1];
    const ids = buildSlides(calm).map((s) => s.id);
    expect(ids).toContain("ritmo");
    expect(ids).not.toContain("colaboracao");
  });

  it("usa o singular quando é um só", () => {
    const text = JSON.stringify(buildSlides(cases[4]![1]));
    expect(text).not.toMatch(/\b1 (contribuições|dias|commits|repositórios)/);
  });
});

describe("desenhos", () => {
  it("apportion sempre soma n", () => {
    for (const w of [[1, 1, 1], [0.38, 0.01, 7], [0, 5], [3]]) {
      expect(apportion(w, 365).reduce((a, b) => a + b, 0)).toBe(365);
    }
    expect(apportion([0, 0], 365)).toEqual([0, 0]);
  });
  it.each(Object.entries(SPRITES))("mascote %s é 16×16 e só usa cores definidas", (_id, sprite) => {
    expect(sprite.rows).toHaveLength(16);
    for (const row of sprite.rows) {
      expect(row).toHaveLength(16);
      for (const ch of row) if (ch !== ".") expect(sprite.colors).toHaveProperty(ch);
    }
    expect(spritePicture(300, 300, 365, sprite).cells).toHaveLength(365);
  });
  it("o identicon é simétrico", () => {
    for (const row of identicon("ana")) expect([...row].reverse().join("")).toBe(row);
  });
});
