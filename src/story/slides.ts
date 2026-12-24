import type { YearStats } from "@/lib/stats/types";
import * as f from "./format";
import { BADGES, levelName, nearMiss, topAchievements } from "./badges";
import {
  badgesPicture,
  barsPicture,
  branchesPicture,
  identiconPicture,
  numberPicture,
  type Picture,
  skylinePicture,
  spritePicture,
  trailPicture,
  wafflePicture,
  yearPicture,
} from "./layouts";
import { SPRITES } from "./sprites";

export interface Slide {
  id: string;
  background: string;
  ink: string;
  title: string;
  /** Texto que substitui o desenho para quem usa leitor de tela. */
  description: string;
  body: string[];
  legend?: { name: string; value: string; color: string }[];
  /** Sol ou lua atrás dos quadrados. */
  orb?: string;
  facts?: { value: string; label: string }[];
  picture: (w: number, h: number) => Picture;
}

const INK = "#1c0d14";
const PAPER = "#ffffff";
/** Por posição, não por linguagem: as cores oficiais de Python e TypeScript são quase iguais. */
const LANGUAGE_COLORS = ["#1e3bff", "#ff5b2e", "#ffc400", "#ff8fcb", "#0c3b2e"];

/** Os números do slide final e do card. */
export function factsOf(stats: YearStats): { value: string; label: string }[] {
  const facts = [
    { value: f.number(stats.total), label: stats.total === 1 ? "contribuição" : "contribuições" },
    { value: f.number(stats.activeDays), label: stats.activeDays === 1 ? "dia ativo" : "dias ativos" },
  ];
  if (stats.streak && stats.streak.length >= 3) {
    facts.push({ value: String(stats.streak.length), label: "dias seguidos" });
  }
  if (stats.languages[0]) facts.push({ value: stats.languages[0].name, label: "linguagem do ano" });
  return facts;
}

export function buildSlides(stats: YearStats): Slide[] {
  const n = stats.days.length;
  const firstName = stats.user.name.split(/\s+/)[0]!;
  const slides: Slide[] = [];

  slides.push({
    id: "capa",
    background: "#ff5b2e",
    ink: INK,
    title: `${firstName}, este foi o seu ${stats.year}`,
    description: `Avatar em pixels de ${stats.user.login}.`,
    body: [`São ${n} quadrados, um para cada dia do ano. Toque para seguir.`],
    picture: (w, h) => identiconPicture(w, h, n, stats.user.login, "#fff3d6"),
  });

  if (stats.total > 0) {
    const body = [
      `${stats.total === 1 ? "contribuição" : "contribuições"} no GitHub, em ${f.plural(stats.activeDays, "dia", "dias diferentes")}.`,
    ];
    if (stats.restricted > 0) {
      body.push(`${f.number(stats.restricted)} ${stats.restricted === 1 ? "veio" : "vieram"} de repositórios privados.`);
    }
    slides.push({
      id: "total",
      background: "#ffe14d",
      ink: INK,
      title: "Somando tudo, foram",
      description: f.number(stats.total),
      body,
      picture: (w, h) => numberPicture(w, h, n, f.number(stats.total), stats.months, INK, "#ff5b2e"),
    });
  }

  if (stats.bestDay && stats.bestMonth) {
    const { bestDay, bestMonth } = stats;
    slides.push({
      id: "ano",
      background: "#0c3b2e",
      ink: "#f2ffe9",
      title: `${f.monthName(bestMonth.month)} foi o seu mês`,
      description: `Calendário do ano. ${f.monthName(bestMonth.month)} teve ${f.plural(bestMonth.count, "contribuição", "contribuições")}.`,
      body: [
        `O dia recorde foi ${f.dayMonth(bestDay.date)}, ${f.weekday(bestDay.date)}, com ${f.plural(bestDay.count, "contribuição", "contribuições")}.`,
      ],
      picture: (w, h) =>
        yearPicture(w, h, stats, {
          levels: ["#1b5443", "#2f8f57", "#5cc05f", "#9be35d", "#e6ff7a"],
          future: "#124536",
          best: "#ff7ac0",
        }),
    });
  }

  if (stats.streak && stats.streak.length >= 3) {
    const { start, end, length } = stats.streak;
    slides.push({
      id: "sequencia",
      background: "#ffb5dc",
      ink: "#3a0726",
      title: `${length} dias sem parar`,
      description: `Trilha do ano com ${length} dias seguidos em destaque.`,
      body: [`Sua maior sequência foi de ${f.dayMonth(start)} a ${f.dayMonth(end)}.`],
      picture: (w, h) =>
        trailPicture(w, h, stats.days, (d) => d.date >= start && d.date <= end, { on: "#d1004f", off: "#e87fba" }),
    });
  } else if (stats.activeDays > 0) {
    slides.push({
      id: "ritmo",
      background: "#ffb5dc",
      ink: "#3a0726",
      title: "Você foi no seu tempo",
      description: `Trilha do ano com ${f.plural(stats.activeDays, "dia ativo", "dias ativos")} em destaque.`,
      body: [`${f.plural(stats.activeDays, "dia ativo", "dias ativos")}. Nem todo ano precisa ser uma maratona.`],
      picture: (w, h) => trailPicture(w, h, stats.days, (d) => d.count > 0, { on: "#d1004f", off: "#e87fba" }),
    });
  }

  if (stats.repos.length > 0) {
    slides.push({
      id: "repositorios",
      background: "#1e3bff",
      ink: PAPER,
      title: `${stats.repos[0]!.name} foi a sua casa`,
      description: "Repositórios com mais commits seus.",
      body: [
        stats.repoCount === 1
          ? "Foi o único repositório público com commits seus."
          : `Você fez commits em ${stats.repoCount} repositórios públicos.`,
      ],
      picture: (w, h) =>
        barsPicture(
          w,
          h,
          n,
          stats.repos.map((r) => ({ label: r.name, detail: f.plural(r.commits, "commit", "commits"), value: r.commits })),
          ["#ffe14d", "#ffb5dc", "#ff7a4d", "#8fd6ff", "#ffffff"],
        ),
    });
  }

  if (stats.languages.length > 0) {
    const top = stats.languages.slice(0, stats.languages.length > 5 ? 4 : 5);
    const rest = stats.languages.slice(top.length);
    const parts = top.map((l, i) => ({ name: l.name, share: l.share, color: LANGUAGE_COLORS[i]! }));
    if (rest.length > 0) {
      parts.push({ name: "Outras", share: rest.reduce((sum, l) => sum + l.share, 0), color: "#c4c4c4" });
    }
    slides.push({
      id: "linguagens",
      background: PAPER,
      ink: INK,
      title: `${top[0]!.name} puxou o seu ano`,
      description: "Proporção de commits pela linguagem principal de cada projeto.",
      body: ["Conta a linguagem principal de cada projeto, pelo número de commits seus."],
      legend: parts.map((p) => ({ name: p.name, value: f.percent(p.share), color: p.color })),
      picture: (w, h) => wafflePicture(w, h, n, parts.map((p) => ({ value: p.share, color: p.color }))),
    });
  }

  if (stats.hours) {
    const { counts, peak, sample } = stats.hours;
    const night = peak >= 19 || peak < 6;
    slides.push({
      id: "horario",
      background: night ? "#3b0f2b" : "#8fd6ff",
      ink: night ? "#ffe3d1" : "#0b2a3c",
      title: `Seu auge é ${f.hour(peak)}`,
      description: `Commits por hora do dia, com pico ${f.hour(peak)}.`,
      body: [`Horário de ${f.plural(sample, "commit", "commits")}, no seu fuso.`],
      orb: night ? "#5c1c43" : "#ffe14d",
      picture: (w, h) =>
        skylinePicture(w, h, n, counts, peak, night ? { window: "#ffc9a3", peak: "#ff5b2e" } : { window: PAPER, peak: "#ff5b2e" }),
    });
  }

  const { pullRequests, reviews, issues } = stats.collaboration;
  const branches = [
    { count: pullRequests, one: "pull request aberto", many: "pull requests abertos", color: "#ffe14d" },
    { count: reviews, one: "revisão feita", many: "revisões feitas", color: "#ffb5dc" },
    { count: issues, one: "issue aberta", many: "issues abertas", color: "#ff9a6b" },
  ].filter((b) => b.count > 0);
  if (branches.length > 0) {
    const popular = stats.popularPullRequest;
    slides.push({
      id: "colaboracao",
      background: "#c70f2b",
      ink: PAPER,
      title: "Código também é conversa",
      description: f.list(branches.map((b) => f.plural(b.count, b.one, b.many))),
      body: popular
        ? [`O papo mais longo: “${popular.title}”, com ${f.plural(popular.comments, "comentário", "comentários")}.`]
        : [],
      picture: (w, h) =>
        branchesPicture(
          w,
          h,
          n,
          branches.map((b) => ({ text: f.number(b.count), detail: b.count === 1 ? b.one : b.many, color: b.color })),
          PAPER,
        ),
    });
  }

  const shelf = topAchievements(stats.achievements);
  if (shelf.length > 0) {
    const all = stats.achievements.length;
    const describe = (list: typeof shelf) =>
      list.map((a) => ({ ...BADGES[a.id], detail: BADGES[a.id].detail(a.value), level: levelName(a.level) }));
    const items = describe(shelf);
    // Em telas baixas, quatro insígnias legíveis valem mais do que seis minúsculas.
    const few = describe(topAchievements(stats.achievements, 4));
    const body: string[] = [];
    // O GitHub só informa quantas contribuições privadas houve por dia, sem dizer o que foram.
    if (stats.restricted > 0) body.push("Dos repositórios privados, só os dias entram na conta.");
    const miss = nearMiss(stats.achievements);
    if (miss) body.push(miss);
    slides.push({
      id: "conquistas",
      background: "#cbb8ff",
      ink: INK,
      title: `Você ganhou ${f.plural(all, "conquista", "conquistas")}`,
      description: f.list(items.map((i) => `${i.name}${i.level ? `, nível ${i.level}` : ""}: ${i.detail}`)),
      body,
      picture: (w, h) => badgesPicture(w, h, n, h < 300 ? few : items),
    });
  }

  const sprite = SPRITES[stats.archetype.id];
  slides.push({
    id: "arquetipo",
    background: sprite.background,
    ink: sprite.ink,
    title: stats.archetype.name,
    description: "Mascote do seu ano, feito de quadrados.",
    body: [stats.archetype.reason],
    facts: factsOf(stats),
    picture: (w, h) => spritePicture(w, h, n, sprite),
  });

  return slides;
}
