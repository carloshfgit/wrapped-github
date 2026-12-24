"use client";

import { MotionConfig, useReducedMotion } from "motion/react";
import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { YearStats } from "@/lib/stats/types";
import { SquareEngine } from "@/story/engine";
import { buildSlides } from "@/story/slides";
import { CardDialog, type SaveFile } from "./CardDialog";
import { SlideView } from "./SlideView";
import { usePageColor } from "./usePageColor";

const SLIDE_MS = 8000;
const TAP_MS = 300;
const SWIPE_PX = 45;

const iconButton = "grid size-11 place-items-center";

interface Props {
  stats: YearStats;
  note?: string;
  saveFile?: SaveFile;
  onClose: () => void;
}

export function Stories({ stats, note, saveFile, onClose }: Props) {
  const slides = useMemo(() => buildSlides(stats), [stats]);
  const [cardOpen, setCardOpen] = useState(false);
  const reduced = useReducedMotion() ?? false;
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const [holding, setHolding] = useState(false);
  const [engine, setEngine] = useState<SquareEngine | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const press = useRef<{ x: number; at: number } | null>(null);

  const last = slides.length - 1;
  const slide = slides[index]!;
  usePageColor(slide.background);
  // Com movimento reduzido, os slides só avançam quando a pessoa pede.
  const paused = userPaused ?? reduced;

  const go = useCallback((to: number) => setIndex(Math.max(0, Math.min(last, to))), [last]);

  useEffect(() => {
    const el = canvas.current!;
    const current = new SquareEngine(el);
    const observer = new ResizeObserver(() => current.resize(el.clientWidth, el.clientHeight));
    observer.observe(el);
    current.resize(el.clientWidth, el.clientHeight);
    setEngine(current);
    return () => {
      observer.disconnect();
      current.stop();
    };
  }, []);

  const elapsed = useRef(0);
  useEffect(() => {
    elapsed.current = 0;
  }, [index]);

  useEffect(() => {
    const paint = () => {
      const share = index === last ? 1 : Math.min(1, elapsed.current / SLIDE_MS);
      if (bar.current) bar.current.style.transform = `scaleX(${share})`;
    };
    paint();
    if (paused || holding || index === last) return;
    let frame = 0;
    let before = performance.now();
    const tick = (now: number) => {
      // O teto evita um salto quando a aba volta do segundo plano.
      elapsed.current += Math.min(100, now - before);
      before = now;
      paint();
      if (elapsed.current >= SLIDE_MS) go(index + 1);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [index, last, paused, holding, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (cardOpen || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
      else if (e.key === "Escape") onClose();
      else if (e.key === " " && !(e.target as Element).closest?.("button, a")) {
        e.preventDefault();
        setUserPaused(!paused);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, paused, cardOpen, go, onClose]);

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest("button, a")) return;
    press.current = { x: e.clientX, at: performance.now() };
    setHolding(true);
  };
  const release = (e: PointerEvent, cancelled = false) => {
    const start = press.current;
    press.current = null;
    setHolding(false);
    if (!start || cancelled) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > SWIPE_PX) go(index + (dx < 0 ? 1 : -1));
    else if (performance.now() - start.at < TAP_MS) {
      const box = stage.current!.getBoundingClientRect();
      go(index + (e.clientX < box.left + box.width * 0.3 ? -1 : 1));
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <main
        className="stage-frame fixed inset-0 flex pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] touch-manipulation justify-center overflow-hidden transition-colors duration-700 select-none motion-reduce:transition-none"
        style={{ background: slide.background, color: slide.ink }}
        onPointerDown={onPointerDown}
        onPointerUp={release}
        onPointerCancel={(e) => release(e, true)}
      >
        <section ref={stage} aria-roledescription="stories" aria-label="Retrospectiva" className="stage relative flex flex-col">
          <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" />

          <header className="relative z-20 px-5 pt-[max(12px,env(safe-area-inset-top))]">
            <div className="flex gap-1">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Ir para ${i + 1} de ${slides.length}: ${s.title}`}
                  aria-current={i === index ? "step" : undefined}
                  onClick={() => go(i)}
                  className="h-6 flex-1"
                >
                  <span className="relative block h-1.5 overflow-hidden">
                    <span className="absolute inset-0 bg-current opacity-30" />
                    <span
                      ref={i === index ? bar : undefined}
                      key={i === index ? "atual" : "parado"}
                      className="absolute inset-0 origin-left bg-current"
                      style={{ transform: `scaleX(${i < index ? 1 : 0})` }}
                    />
                  </span>
                </button>
              ))}
            </div>
            <div className="-mr-3 flex items-center justify-between">
              <span className="text-[14px] font-semibold">{note}</span>
              <span className="flex">
                <button
                  type="button"
                  className={iconButton}
                  aria-label={paused ? "Continuar" : "Pausar"}
                  onClick={() => setUserPaused(!paused)}
                >
                  <svg viewBox="0 0 16 16" className="size-4 fill-current" aria-hidden>
                    <path d={paused ? "M3 1l12 7-12 7z" : "M2 1h4v14H2zM10 1h4v14h-4z"} />
                  </svg>
                </button>
                <button type="button" className={iconButton} aria-label="Fechar" onClick={onClose}>
                  <svg viewBox="0 0 16 16" className="size-4 stroke-current" strokeWidth="3" aria-hidden>
                    <path d="M2 2l12 12M14 2L2 14" />
                  </svg>
                </button>
              </span>
            </div>
          </header>

          {engine && (
            <SlideView
              key={slide.id}
              slide={slide}
              engine={engine}
              stage={stage}
              announce={paused}
              reduced={reduced}
              finale={index === last ? { restart: () => go(0), openCard: () => setCardOpen(true) } : undefined}
            />
          )}
        </section>

        {[-1, 1].map((step) => (
          <button
            key={step}
            type="button"
            aria-label={step < 0 ? "Anterior" : "Próximo"}
            disabled={step < 0 ? index === 0 : index === last}
            onClick={() => go(index + step)}
            className="absolute top-1/2 hidden size-14 place-items-center disabled:opacity-25 md:grid"
            style={step < 0 ? { left: "max(0px, calc(50cqw - 28.125cqh - 80px))" } : { right: "max(0px, calc(50cqw - 28.125cqh - 80px))" }}
          >
            <svg viewBox="0 0 16 16" className="size-7 fill-none stroke-current" strokeWidth="2.5" aria-hidden>
              <path d={step < 0 ? "M11 1L4 8l7 7" : "M5 1l7 7-7 7"} />
            </svg>
          </button>
        ))}
      </main>
      {cardOpen && <CardDialog stats={stats} saveFile={saveFile} onClose={() => setCardOpen(false)} />}
    </MotionConfig>
  );
}
