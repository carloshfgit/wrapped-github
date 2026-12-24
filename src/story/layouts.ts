import type { DayStat, YearStats } from "@/lib/stats/types";
import { DIGITS, type Sprite } from "./sprites";

/** Um quadrado: centro, lado, cor. Cada layout devolve sempre um por dia do ano. */
export interface Cell {
  x: number;
  y: number;
  size: number;
  color: string;
}

export interface Label {
  x: number;
  y: number;
  text: string;
  detail?: string;
  /** "row" ocupa a largura toda, com o detalhe à direita; "stat" é um número grande. */
  kind: "center" | "row" | "stat" | "badge";
  /** Largura máxima, em "badge". */
  width?: number;
  strong?: boolean;
}

export interface Picture {
  cells: Cell[];
  labels: Label[];
}

/** Reparte n quadrados na proporção dos pesos; a soma é sempre exatamente n. */
export function apportion(weights: number[], n: number): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return weights.map(() => 0);
  const exact = weights.map((w) => (w / total) * n);
  const out = exact.map(Math.floor);
  const order = exact
    .map((v, i) => [v - Math.floor(v), i] as const)
    .sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  let left = n - out.reduce((a, b) => a + b, 0);
  for (const [, i] of order) {
    if (left-- <= 0) break;
    out[i]!++;
  }
  return out;
}

/** Completa a lista com quadrados de lado zero, escondidos num ponto. */
function fill(cells: Cell[], n: number, x: number, y: number): Cell[] {
  const out = cells.slice(0, n);
  while (out.length < n) out.push({ x, y, size: 0, color: cells[0]?.color ?? "#000000" });
  return out;
}

/** Desenha um bitmap com blocos de k×k quadrados. */
function bitmap(rows: string[], unit: number, k: number, left: number, top: number, color: (ch: string) => string) {
  const cells: Cell[] = [];
  const step = unit / k;
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === ".") return;
      for (let i = 0; i < k * k; i++) {
        cells.push({
          x: left + c * unit + ((i % k) + 0.5) * step,
          y: top + r * unit + (Math.floor(i / k) + 0.5) * step,
          size: step * 0.9,
          color: color(ch),
        });
      }
    }),
  );
  return cells;
}

function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
}

/** Avatar simétrico de 5×5, gerado a partir do login. */
export function identicon(login: string): string[] {
  const h = hash(login);
  const rows = Array.from({ length: 5 }, (_, r) => {
    const bit = (c: number) => ((h >>> (r * 3 + c)) & 1 ? "#" : ".");
    return [bit(0), bit(1), bit(2), bit(1), bit(0)].join("");
  });
  // A coluna do meio sempre acesa evita desenhos vazios.
  return rows.map((row, r) => (r % 2 === 0 ? `${row.slice(0, 2)}#${row.slice(3)}` : row));
}

export function identiconPicture(w: number, h: number, n: number, login: string, color: string): Picture {
  const rows = identicon(login);
  const lit = rows.join("").replaceAll(".", "").length;
  const k = Math.max(1, Math.floor(Math.sqrt(n / lit)));
  const unit = Math.min(w, h) / 5;
  const cells = bitmap(rows, unit, k, (w - unit * 5) / 2, (h - unit * 5) / 2, () => color);
  return { cells: fill(cells, n, w / 2, h / 2), labels: [] };
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Torres lado a lado, com a base em `bottom`; escolhe a largura que deixa os quadrados maiores. */
function towers(counts: number[], w: number, bottom: number, height: number, color: (index: number) => string): Cell[] {
  const lot = w / counts.length;
  const most = Math.max(1, ...counts);
  let wide = 1;
  let step = 0;
  for (let k = 1; k <= 8; k++) {
    const s = Math.min((lot * 0.9) / k, height / Math.ceil(most / k));
    if (s > step) [step, wide] = [s, k];
  }
  return counts.flatMap((count, index) => {
    const left = (index + 0.5) * lot - (wide * step) / 2;
    return Array.from({ length: count }, (_, i) => ({
      x: left + ((i % wide) + 0.5) * step,
      y: bottom - (Math.floor(i / wide) + 0.5) * step,
      size: step * 0.87,
      color: color(index),
    }));
  });
}

/** O total em algarismos; os quadrados que sobram mostram os meses. */
export function numberPicture(
  w: number,
  h: number,
  n: number,
  text: string,
  months: number[],
  color: string,
  monthColor: string,
): Picture {
  const rows = Array.from({ length: 7 }, (_, r) =>
    [...text].map((ch) => DIGITS[ch]?.[r] ?? "").join("."),
  );
  const columns = rows[0]!.length;
  const lit = rows.join("").replaceAll(".", "").length;
  const k = Math.max(1, Math.floor(Math.sqrt(n / lit)));
  const unit = Math.min(w / columns, (h * 0.55) / 7);
  const digits = bitmap(rows, unit, k, (w - columns * unit) / 2, 0, () => color);

  const footer = 24;
  const room = h - footer - unit * 7 - h * 0.07;
  const counts = apportion(months, Math.max(0, n - digits.length));
  const cells = [...digits, ...towers(counts, w, h - footer, room, () => monthColor)];
  const labels = MONTHS.map(
    (month, i): Label => ({ x: ((i + 0.5) * w) / 12, y: h - footer / 2 + 2, text: month[0]!.toUpperCase(), kind: "center" }),
  );
  return { cells: fill(cells, n, w / 2, h), labels };
}

export function yearPicture(
  w: number,
  h: number,
  stats: Pick<YearStats, "days" | "bestDay" | "bestMonth">,
  colors: { levels: string[]; future: string; best: string },
): Picture {
  const labelHeight = 20;
  const step = Math.min(w / 23.4, (h / 4 - labelHeight - 6) / 6);
  const blockWidth = step * 7;
  const gap = Math.min((w - blockWidth * 3) / 2, step * 2);
  const left = (w - blockWidth * 3 - gap * 2) / 2;
  const blockHeight = h / 4;
  const origin = (month: number) => ({
    x: left + (month % 3) * (blockWidth + gap),
    y: Math.floor(month / 3) * blockHeight + labelHeight,
  });

  const cells = stats.days.map((day): Cell => {
    const [year, month, date] = day.date.split("-").map(Number) as [number, number, number];
    const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const slot = firstWeekday + date - 1;
    const { x, y } = origin(month - 1);
    const best = day.date === stats.bestDay?.date;
    return {
      x: x + ((slot % 7) + 0.5) * step,
      y: y + (Math.floor(slot / 7) + 0.5) * step,
      size: step * (best ? 1.25 : 0.86),
      color: best ? colors.best : day.level === null ? colors.future : colors.levels[day.level]!,
    };
  });
  const labels = MONTHS.map((text, month): Label => {
    const { x, y } = origin(month);
    return { x: x + blockWidth / 2, y: y - labelHeight / 2 - 1, text, kind: "center", strong: month === stats.bestMonth?.month };
  });
  return { cells, labels };
}

/** O ano inteiro em ziguezague; os dias escolhidos crescem e formam a trilha. */
export function trailPicture(
  w: number,
  h: number,
  days: DayStat[],
  chosen: (day: DayStat) => boolean,
  colors: { on: string; off: string },
): Picture {
  const n = days.length;
  let columns = Math.max(1, Math.round(Math.sqrt((n * w) / h)));
  while (Math.ceil(n / columns) * (w / columns) > h) columns++;
  const step = w / columns;
  const top = (h - Math.ceil(n / columns) * step) / 2;
  const cells = days.map((day, i): Cell => {
    const row = Math.floor(i / columns);
    const c = row % 2 === 0 ? i % columns : columns - 1 - (i % columns);
    const on = chosen(day);
    return {
      x: (c + 0.5) * step,
      y: top + (row + 0.5) * step,
      size: step * (on ? 0.94 : 0.34),
      color: on ? colors.on : colors.off,
    };
  });
  return { cells, labels: [] };
}

export function barsPicture(
  w: number,
  h: number,
  n: number,
  items: { label: string; detail: string; value: number }[],
  colors: string[],
): Picture {
  const counts = apportion(items.map((i) => i.value), n);
  const most = Math.max(...counts);
  const rowHeight = Math.min(h / items.length, h * 0.5);
  const labelHeight = 28;
  const room = rowHeight - labelHeight - 10;
  let thickness = 1;
  let step = 0;
  for (let t = 1; t <= 24; t++) {
    const s = Math.min(w / Math.ceil(most / t), room / t);
    if (s > step) [step, thickness] = [s, t];
  }
  const top = (h - rowHeight * items.length) / 2;
  const cells: Cell[] = [];
  counts.forEach((count, r) => {
    for (let i = 0; i < count; i++) {
      cells.push({
        x: (Math.floor(i / thickness) + 0.5) * step,
        y: top + r * rowHeight + labelHeight + ((i % thickness) + 0.5) * step,
        size: step * 0.88,
        color: colors[r % colors.length]!,
      });
    }
  });
  const labels = items.map(
    (item, r): Label => ({
      x: 0,
      y: top + r * rowHeight + labelHeight / 2,
      text: item.label,
      detail: item.detail,
      kind: "row",
      strong: r === 0,
    }),
  );
  return { cells, labels };
}

export function wafflePicture(w: number, h: number, n: number, parts: { value: number; color: string }[]): Picture {
  const counts = apportion(parts.map((p) => p.value), n);
  let columns = Math.max(1, Math.round(Math.sqrt((n * w) / h)));
  while (Math.ceil(n / columns) * (w / columns) > h) columns++;
  const step = w / columns;
  const top = (h - Math.ceil(n / columns) * step) / 2;
  const cells: Cell[] = [];
  counts.forEach((count, part) => {
    for (let i = 0; i < count; i++) {
      const at = cells.length;
      cells.push({
        x: ((at % columns) + 0.5) * step,
        y: top + (Math.floor(at / columns) + 0.5) * step,
        size: step * 0.88,
        color: parts[part]!.color,
      });
    }
  });
  return { cells: fill(cells, n, w / 2, h / 2), labels: [] };
}

/** Uma cidade de 24 prédios: um por hora, com a altura dada pelos commits. */
export function skylinePicture(
  w: number,
  h: number,
  n: number,
  hours: number[],
  peak: number,
  colors: { window: string; peak: string },
): Picture {
  const counts = apportion(hours, n);
  const footer = 26;
  const lot = w / 24;
  const cells = towers(counts, w, h - footer, h - footer, (hour) => (hour === peak ? colors.peak : colors.window));
  const labels = [0, 6, 12, 18, 23].map(
    (hour): Label => ({ x: (hour + 0.5) * lot, y: h - footer / 2 + 2, text: `${hour}h`, kind: "center", strong: hour === peak }),
  );
  return { cells, labels };
}

/** Um grafo de branches em grade: a linha principal e um desvio para cada tipo de colaboração. */
export function branchesPicture(
  w: number,
  h: number,
  n: number,
  branches: { text: string; detail: string; color: string }[],
  mainColor: string,
): Picture {
  const lanes = 3;
  const slice = h / branches.length;
  const build = (step: number): Cell[] => {
    const cells: Cell[] = [];
    const put = (column: number, row: number, color: string) =>
      cells.push({ x: (column + 0.5) * step, y: (row + 0.5) * step, size: step * 0.88, color });
    for (let row = 0; row < Math.floor(h / step); row++) {
      for (let lane = 0; lane < lanes; lane++) put(lane, row, mainColor);
    }
    const right = Math.floor((w * 0.34) / step);
    branches.forEach((b, i) => {
      const top = Math.ceil((i * slice + slice * 0.14) / step);
      const bottom = Math.floor(((i + 1) * slice - slice * 0.14) / step);
      for (let row = top; row < bottom; row++) {
        const arm = row < top + lanes || row >= bottom - lanes;
        for (let column = arm ? lanes : right - lanes; column < right; column++) {
          const corner = column === right - 1 && (row === top || row === bottom - 1);
          if (!corner) put(column, row, b.color);
        }
      }
    });
    return cells;
  };
  // O menor quadrado com que o desenho inteiro ainda cabe em n.
  let step = 4;
  while (build(step).length > n) step += 0.25;
  const labels = branches.map(
    (b, i): Label => ({ x: w * 0.42, y: (i + 0.5) * slice, text: b.text, detail: b.detail, kind: "stat" }),
  );
  return { cells: fill(build(step), n, 0, h / 2), labels };
}

export function spritePicture(w: number, h: number, n: number, sprite: Sprite): Picture {
  const unit = Math.min(w, h) / 16;
  const cells = bitmap(sprite.rows, unit, 1, (w - unit * 16) / 2, (h - unit * 16) / 2, (ch) => sprite.colors[ch] ?? sprite.ink);
  return { cells: fill(cells, n, w / 2, h / 2), labels: [] };
}

/** Uma estante de insígnias: o ícone e, ao lado, um quadrado de 1×1 a 4×4 com o nível. */
export function badgesPicture(
  w: number,
  h: number,
  n: number,
  items: { name: string; detail: string; icon: string[]; color: string; level: number | null }[],
  ghost: string,
): Picture {
  const columns = items.length > 3 ? 2 : 1;
  const rows = Math.ceil(items.length / columns);
  const gutter = 14;
  const footer = 44;
  const width = (w - gutter * (columns - 1)) / columns;
  const height = Math.min(h / rows, columns === 1 ? 240 : 190);
  const top = (h - height * rows) / 2;
  // O ícone mais largo tem 9 quadrados; depois vêm um espaço e os 4 do nível.
  const step = Math.min(width / 14, (height - footer - 12) / 7);
  const cells: Cell[] = [];
  const labels: Label[] = [];
  items.forEach((item, i) => {
    const left = (i % columns) * (width + gutter);
    const y = top + Math.floor(i / columns) * height + 6;
    cells.push(...bitmap(item.icon, step, 1, left, y, () => item.color));
    if (item.level !== null) {
      const x = left + (item.icon[0]!.length + 1) * step;
      for (let slot = 0; slot < 16; slot++) {
        const [column, up] = [slot % 4, Math.floor(slot / 4)];
        const on = column < item.level && up < item.level;
        cells.push({
          x: x + (column + 0.5) * step,
          y: y + (6.5 - up) * step,
          size: step * (on ? 0.9 : 0.3),
          color: on ? item.color : ghost,
        });
      }
    }
    labels.push({ x: left, y: y + 7 * step + footer / 2, text: item.name, detail: item.detail, kind: "badge", width });
  });
  return { cells: fill(cells, n, w / 2, h / 2), labels };
}
