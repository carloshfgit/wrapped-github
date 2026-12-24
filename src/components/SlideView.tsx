"use client";

import { motion } from "motion/react";
import { type RefObject, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { SquareEngine } from "@/story/engine";
import type { Slide } from "@/story/slides";

const enter = (delay: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: [0.2, 0.8, 0.2, 1] as const },
});

interface Props {
  slide: Slide;
  engine: SquareEngine;
  stage: RefObject<HTMLDivElement | null>;
  announce: boolean;
  reduced: boolean;
  /** Botões do último slide. */
  finale?: { restart: () => void; openCard: () => void };
}

export function SlideView({ slide, engine, stage, announce, reduced, finale }: Props) {
  const field = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const shown = useRef(false);

  // O texto define o espaço que sobra; o desenho é calculado para caber nele.
  useLayoutEffect(() => {
    const measure = () => {
      const f = field.current!.getBoundingClientRect();
      const s = stage.current!.getBoundingClientRect();
      const next = { x: f.left - s.left, y: f.top - s.top, w: f.width, h: f.height };
      setBox((old) =>
        old && old.x === next.x && old.y === next.y && old.w === next.w && old.h === next.h ? old : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(field.current!);
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, [stage]);

  const picture = useMemo(() => (box && box.w > 0 && box.h > 0 ? slide.picture(box.w, box.h) : null), [slide, box]);

  useLayoutEffect(() => {
    if (!picture || !box) return;
    const cells = picture.cells.map((c) => ({ ...c, x: c.x + box.x, y: c.y + box.y }));
    engine.show(cells, !shown.current && !reduced);
    shown.current = true;
  }, [picture, box, engine, reduced]);

  return (
    <article
      aria-live={announce ? "polite" : "off"}
      className="flex min-h-0 flex-1 flex-col px-5 pt-1 pb-[max(24px,env(safe-area-inset-bottom))]"
    >
      <motion.h1 {...enter(0)} className="display text-[clamp(1.6rem,10cqw,3.4rem)]">
        {slide.title}
      </motion.h1>

      <div ref={field} className="relative my-[clamp(12px,5cqw,28px)] min-h-0 flex-1">
        <p className="sr-only">{slide.description}</p>
        {slide.orb && (
          <motion.span
            aria-hidden
            {...enter(0.1)}
            className="absolute top-0 right-[6%] aspect-square w-[34%] rounded-full"
            style={{ background: slide.orb }}
          />
        )}
        {picture?.labels.map((label, i) => (
          <div
            key={`${label.x},${label.y}`}
            className={`absolute z-20 ${label.kind === "row" ? "w-full" : ""}`}
            style={{
              left: label.x,
              top: label.y,
              transform: label.kind === "center" ? "translate(-50%,-50%)" : "translateY(-50%)",
            }}
          >
            <motion.div {...enter(0.35 + i * 0.02)}>
              {label.kind === "center" && (
                <span className={`text-[14px] leading-none ${label.strong ? "font-extrabold underline decoration-2 underline-offset-4" : "font-medium"}`}>
                  {label.text}
                </span>
              )}
              {label.kind === "row" && (
                <span className="flex items-baseline justify-between gap-3 text-[16px] leading-none">
                  <span className={`truncate py-0.5 ${label.strong ? "font-extrabold" : "font-semibold"}`}>{label.text}</span>
                  <span className="shrink-0 text-[14px]">{label.detail}</span>
                </span>
              )}
              {label.kind === "tag" && (
                <span className="block px-1.5 py-1 text-[13px] leading-none font-bold text-white" style={{ background: label.color }}>
                  {label.text}
                </span>
              )}
              {label.kind === "badge" && (
                <span className="block" style={{ width: label.width }}>
                  <span className="block truncate text-[16px] leading-tight font-extrabold">{label.text}</span>
                  <span className="block truncate text-[14px] leading-tight">{label.detail}</span>
                </span>
              )}
              {label.kind === "stat" && (
                <>
                  <span className="display block text-[clamp(2.2rem,15cqw,4.6rem)]">{label.text}</span>
                  <span className="mt-1 block text-[16px] leading-tight font-semibold">{label.detail}</span>
                </>
              )}
            </motion.div>
          </div>
        ))}
      </div>

      {slide.legend && (
        <motion.ul {...enter(0.3)} className="mb-3 grid grid-cols-2 gap-x-5 gap-y-1.5 text-[16px] font-semibold">
          {slide.legend.map((item) => (
            <li key={item.name} className="flex min-w-0 items-center gap-2">
              <span aria-hidden className="size-4 shrink-0" style={{ background: item.color }} />
              <span className="truncate">{item.name}</span>
              <span className="ml-auto font-extrabold">{item.value}</span>
            </li>
          ))}
        </motion.ul>
      )}

      {slide.body.map((line, i) => (
        <motion.p key={line} {...enter(0.2 + i * 0.08)} className="mt-1 text-[clamp(16px,4.4cqw,21px)] leading-snug font-medium text-pretty">
          {line}
        </motion.p>
      ))}

      {slide.facts && (
        <motion.dl {...enter(0.4)} className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-t-2 border-current pt-3">
          {slide.facts.map((fact) => (
            <div key={fact.label} className="flex min-w-0 flex-col-reverse justify-end">
              <dt className="text-[14px] leading-tight">{fact.label}</dt>
              <dd className="truncate text-[clamp(1.2rem,6cqw,1.8rem)] leading-tight font-extrabold tracking-tight">{fact.value}</dd>
            </div>
          ))}
        </motion.dl>
      )}

      {finale && (
        <motion.div {...enter(0.5)} className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={finale.openCard}
            className="min-h-12 flex-1 text-[16px] font-bold"
            style={{ background: slide.ink, color: slide.background }}
          >
            Criar card
          </button>
          <button type="button" onClick={finale.restart} className="min-h-12 flex-1 border-2 border-current text-[16px] font-bold">
            Ver de novo
          </button>
        </motion.div>
      )}
    </article>
  );
}
