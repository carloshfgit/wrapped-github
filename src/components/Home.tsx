"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { PERSONAS } from "@/lib/demo/personas";
import { SquareEngine } from "@/story/engine";
import { spritePicture } from "@/story/layouts";
import { SPRITES } from "@/story/sprites";
import { usePageColor } from "./usePageColor";

const CAST = [SPRITES.coruja, SPRITES.lince, SPRITES.maratona, SPRITES.nomade, SPRITES.madrugada, SPRITES.broto];
const HOLD_MS = 3200;

export interface Account {
  /** null: ninguém entrou ainda. */
  login: string | null;
  /** A última tentativa de entrar não deu certo. */
  failed: boolean;
  enter: () => Promise<void>;
  leave: () => Promise<void>;
}

const primary = "inline-flex min-h-13 items-center px-6 text-[18px] font-bold";

/** Sem `account`, a página mostra só a demo. */
export function Home({ account }: { account?: Account }) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<SquareEngine | null>(null);
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const drawn = useRef(-1);
  const sprite = CAST[index]!;
  usePageColor(sprite.background);

  useEffect(() => {
    const el = canvas.current!;
    const current = new SquareEngine(el);
    engine.current = current;
    const observer = new ResizeObserver(() => {
      const [w, h] = [el.clientWidth, el.clientHeight];
      current.resize(w, h);
      setBox({ w, h });
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      current.stop();
    };
  }, []);

  useEffect(() => {
    if (box.w === 0) return;
    const { cells } = spritePicture(box.w, box.h, 365, sprite);
    engine.current?.show(cells, drawn.current !== index && !reduced);
    drawn.current = index;
  }, [box, index, sprite, reduced]);

  // Mostra o elenco uma vez e para na última figura.
  useEffect(() => {
    if (reduced || index >= CAST.length - 1) return;
    const timer = setTimeout(() => setIndex(index + 1), HOLD_MS);
    return () => clearTimeout(timer);
  }, [index, reduced]);

  return (
    <main
      className="safe-area min-h-full transition-colors duration-1000 motion-reduce:transition-none"
      style={{ background: sprite.background, color: sprite.ink }}
    >
      <div className="mx-auto grid min-h-safe max-w-[1240px] grid-cols-1 content-center items-center gap-x-16 gap-y-8 px-5 py-8 md:grid-cols-2 md:px-10">
        <canvas
          ref={canvas}
          aria-hidden
          className="mx-auto aspect-square w-full max-w-[min(300px,38dvh)] md:order-2 md:max-w-[min(520px,76dvh)]"
        />
        <div>
          <h1 className="display text-[clamp(2.1rem,5vw,3.6rem)]">Seu ano no GitHub, quadrado por quadrado</h1>
          <p className="mt-4 max-w-[46ch] text-[17px] leading-normal">
            365 quadrados, um por dia, se reorganizam para mostrar seus commits, sua melhor sequência, seu horário e a
            figura que combina com o seu ano.
          </p>
          {account && (
            <div className="mt-6">
              {account.failed && !account.login && (
                <p role="alert" className="mb-3 text-[16px] font-bold">
                  O login não foi concluído. Tente de novo.
                </p>
              )}
              {account.login ? (
                <form action={account.leave} className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <a href="/retrospectiva" className={primary} style={{ background: sprite.ink, color: sprite.background }}>
                    Ver a minha retrospectiva
                  </a>
                  <button type="submit" className="min-h-11 text-[16px] font-semibold underline underline-offset-4">
                    Sair de @{account.login}
                  </button>
                </form>
              ) : (
                <form action={account.enter}>
                  <button type="submit" className={primary} style={{ background: sprite.ink, color: sprite.background }}>
                    Entrar com GitHub
                  </button>
                  <p className="mt-2 max-w-[46ch] text-[15px] leading-snug">
                    Pedimos só a leitura do seu perfil. Não acessamos código privado e não guardamos os seus dados.
                  </p>
                </form>
              )}
            </div>
          )}
          <h2 className="mt-8 text-[17px] font-bold">Veja com uma pessoa de exemplo</h2>
          <ul className="mt-2 max-w-[480px] border-t-2 border-current">
            {PERSONAS.map((p) => (
              <li key={p.slug} className="border-b-2 border-current">
                <a href={`#${p.slug}`} className="group flex min-h-16 items-center justify-between gap-4 py-2">
                  <span>
                    <span className="block text-[19px] leading-tight font-extrabold">{p.name}</span>
                    <span className="block text-[15px] leading-snug">{p.summary}</span>
                  </span>
                  <span
                    aria-hidden
                    className="size-0 shrink-0 border-y-[9px] border-l-[15px] border-y-transparent border-l-current transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                  />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[14px]">
            Pessoas e números inventados. Projeto independente, sem vínculo com o GitHub.
          </p>
        </div>
      </div>
    </main>
  );
}
