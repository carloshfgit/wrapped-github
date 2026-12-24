import { SITE_HOST } from "@/lib/site";
import type { YearStats } from "@/lib/stats/types";
import { spritePicture } from "./layouts";
import { factsOf } from "./slides";
import { SPRITES } from "./sprites";

export const CARD_FORMATS = {
  stories: { name: "Stories", width: 1080, height: 1920 },
  post: { name: "Post", width: 1200, height: 630 },
} as const;
export type CardFormat = keyof typeof CARD_FORMATS;

const FAMILY = '"Mona Sans Variable", system-ui, sans-serif';
const title = (px: number) => `850 expanded ${px}px ${FAMILY}`;
const text = (px: number, weight = 500) => `${weight} ${px}px ${FAMILY}`;

type Ctx = CanvasRenderingContext2D;

export function wrap(measure: (s: string) => number, content: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of content.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Diminui a letra até o texto caber no número de linhas e na largura pedidos. */
function fit(ctx: Ctx, content: string, font: (px: number) => string, px: number, max: number, maxLines: number) {
  for (let size = px; ; size -= 2) {
    ctx.font = font(size);
    const lines = maxLines === 1 ? [content] : wrap((s) => ctx.measureText(s).width, content, max);
    const fits = lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= max);
    if (fits || size <= 14) return { size, lines };
  }
}

/** O calendário do ano numa faixa: uma coluna por semana. */
function drawYear(ctx: Ctx, stats: YearStats, ink: string, x: number, y: number, width: number) {
  const offset = new Date(`${stats.days[0]!.date}T00:00:00Z`).getUTCDay();
  const weeks = Math.ceil((stats.days.length + offset) / 7);
  const step = width / weeks;
  const opacity = [0.16, 0.38, 0.58, 0.8, 1];
  ctx.fillStyle = ink;
  stats.days.forEach((day, i) => {
    const slot = i + offset;
    ctx.globalAlpha = day.level === null ? 0.07 : opacity[day.level]!;
    ctx.fillRect(x + Math.floor(slot / 7) * step, y + (slot % 7) * step, step * 0.84, step * 0.84);
  });
  ctx.globalAlpha = 1;
}

const yearHeight = (width: number) => (width / 53) * 7;

function drawSprite(ctx: Ctx, stats: YearStats, x: number, y: number, size: number) {
  for (const c of spritePicture(size, size, 365, SPRITES[stats.archetype.id]).cells) {
    if (c.size === 0) continue;
    ctx.fillStyle = c.color;
    ctx.fillRect(x + c.x - c.size / 2, y + c.y - c.size / 2, c.size, c.size);
  }
}

export async function drawCard(canvas: HTMLCanvasElement, stats: YearStats, format: CardFormat): Promise<void> {
  // O canvas não espera a fonte sozinho: sem isto, a primeira imagem sairia com a fonte do sistema.
  await Promise.all([title(80), text(30), text(30, 700)].map((font) => document.fonts.load(font, "Añ1")));
  const { width, height } = CARD_FORMATS[format];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const sprite = SPRITES[stats.archetype.id];
  ctx.fillStyle = sprite.background;
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = "alphabetic";

  const tall = format === "stories";
  // Nos stories, o topo e o pé ficam livres para os botões do aplicativo.
  const s = tall
    ? { x: 84, top: 230, bottom: 1700, column: 912, title: 136, body: 42, small: 38, value: 74, perRow: 2 }
    : { x: 56, top: 84, bottom: 574, column: 640, title: 76, body: 27, small: 24, value: 40, perRow: 4 };
  const right = s.x + s.column;
  const ink = () => {
    ctx.fillStyle = sprite.ink;
  };

  ink();
  const year = String(stats.year);
  ctx.font = text(s.small, 700);
  const yearWidth = ctx.measureText(year).width;
  ctx.fillText(year, right - yearWidth, s.top);
  fit(ctx, `@${stats.user.login}`, (px) => text(px, 700), s.small, s.column - yearWidth - 30, 1);
  ctx.fillText(`@${stats.user.login}`, s.x, s.top);

  const heading = fit(ctx, stats.archetype.name, title, s.title, s.column, 2);
  let y = s.top + s.small * 0.5;
  for (const line of heading.lines) {
    y += heading.size;
    ctx.fillText(line, s.x - heading.size * 0.04, y);
  }
  const headingEnd = y + heading.size * 0.25;

  // Daqui em diante, de baixo para cima: o mascote fica com o espaço que sobrar.
  ctx.font = text(s.small, 600);
  const brand = "GitHub Wrapped";
  ctx.fillText(brand, s.x, s.bottom);
  // O endereço vai na própria imagem: há aplicativos que descartam a mensagem que a acompanha.
  fit(ctx, SITE_HOST, (px) => text(px), s.small, s.column - ctx.measureText(brand).width - 32, 1);
  ctx.fillText(SITE_HOST, right - ctx.measureText(SITE_HOST).width, s.bottom);
  y = s.bottom - s.small * 1.7 - yearHeight(s.column);
  drawYear(ctx, stats, sprite.ink, s.x, y, s.column);

  ink();
  const facts = factsOf(stats);
  // Na linha única, os números ficam juntos e a linguagem, que é a última, usa o resto da largura.
  const cellWidth = tall ? s.column / 2 : 145;
  const rowHeight = s.value + s.small * 1.75;
  const rows = Math.ceil(facts.length / s.perRow);
  const factsTop = y - rows * rowHeight - (tall ? 16 : 0);
  facts.forEach((fact, i) => {
    const fx = s.x + (i % s.perRow) * cellWidth;
    const room = (tall || i < facts.length - 1 ? cellWidth : right - fx) - 14;
    const fy = factsTop + Math.floor(i / s.perRow) * rowHeight;
    fit(ctx, fact.value, (px) => text(px, 850), s.value, room, 1);
    ctx.fillText(fact.value, fx, fy + s.value * 0.8);
    fit(ctx, fact.label, (px) => text(px), tall ? s.small * 0.9 : 20, room, 1);
    ctx.fillText(fact.label, fx, fy + s.value * 0.8 + s.small * 1.1);
  });

  const reason = fit(ctx, stats.archetype.reason, (px) => text(px), s.body, s.column, 3);
  const reasonTop = tall ? factsTop - 50 - reason.lines.length * reason.size * 1.3 : headingEnd + 6;
  reason.lines.forEach((line, i) => ctx.fillText(line, s.x, reasonTop + (i + 0.85) * reason.size * 1.3));

  if (tall) {
    const room = reasonTop - headingEnd;
    const size = Math.min(s.column, room - 70);
    drawSprite(ctx, stats, (width - size) / 2, headingEnd + (room - size) / 2, size);
  } else {
    const size = width - right - s.x * 2;
    drawSprite(ctx, stats, right + s.x, (height - size) / 2, size);
  }
}
