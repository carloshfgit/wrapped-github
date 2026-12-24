import { animate } from "motion";
import type { Cell } from "./layouts";

type Rgb = [number, number, number];
interface Live {
  x: number;
  y: number;
  size: number;
  rgb: Rgb;
}

const DURATION = 1.15;
/** Fração da animação usada para escalonar as partidas. */
const STAGGER = 0.4;

const cache = new Map<string, Rgb>();
function toRgb(hex: string): Rgb {
  let rgb = cache.get(hex);
  if (!rgb) {
    const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
    const v = Number.parseInt(full.slice(1), 16) || 0;
    rgb = [v >> 16, (v >> 8) & 255, v & 255];
    cache.set(hex, rgb);
  }
  return rgb;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Desenha os quadrados e os leva de um arranjo ao próximo. */
export class SquareEngine {
  private live: Live[] = [];
  private running: { stop: () => void } | null = null;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
  }

  resize(width: number, height: number) {
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.draw();
  }

  show(cells: Cell[], animated: boolean) {
    this.running?.stop();
    this.running = null;
    const target = cells.map((c): Live => ({ x: c.x, y: c.y, size: c.size, rgb: toRgb(c.color) }));
    if (!animated) {
      this.live = target;
      this.draw();
      return;
    }
    const from = target.map((t, i) => this.live[i] ?? { ...t, size: 0 });
    // Atraso pseudoaleatório fixo por quadrado: o bando parte aos poucos.
    const delay = target.map((_, i) => ((i * 0.618034) % 1) * STAGGER);
    this.running = animate(0, 1, {
      duration: DURATION,
      ease: "linear",
      onUpdate: (time) => {
        this.live = target.map((to, i) => {
          const a = from[i]!;
          const t = ease(Math.min(1, Math.max(0, (time - delay[i]!) / (1 - STAGGER))));
          return {
            x: mix(a.x, to.x, t),
            y: mix(a.y, to.y, t),
            size: mix(a.size, to.size, t),
            rgb: [mix(a.rgb[0], to.rgb[0], t), mix(a.rgb[1], to.rgb[1], t), mix(a.rgb[2], to.rgb[2], t)],
          };
        });
        this.draw();
      },
    });
  }

  stop() {
    this.running?.stop();
  }

  private draw() {
    const { ctx, canvas } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    for (const { x, y, size, rgb } of this.live) {
      if (size < 0.2) continue;
      ctx.fillStyle = `rgb(${rgb[0] | 0} ${rgb[1] | 0} ${rgb[2] | 0})`;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
}
