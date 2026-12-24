"use client";

import { useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GitHubErrorKind } from "@/lib/github/client";
import { ERROR_TEXT, retroYear } from "@/lib/retro";
import type { YearStats } from "@/lib/stats/types";
import { SquareEngine } from "@/story/engine";
import { identiconPicture, wafflePicture } from "@/story/layouts";
import { Stories } from "./Stories";

type State = { kind: "loading" } | { kind: "ready"; stats: YearStats } | { kind: "error"; error: GitHubErrorKind };

export function Retro({ login, enter }: { login: string; enter: () => Promise<void> }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const load = async (): Promise<State> => {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const res = await fetch(`/api/retrospectiva?fuso=${encodeURIComponent(zone)}`, { signal: controller.signal });
      const body: unknown = await res.json();
      if (res.ok) return { kind: "ready", stats: body as YearStats };
      const error = (body as { error?: string }).error;
      return { kind: "error", error: error && error in ERROR_TEXT ? (error as GitHubErrorKind) : "unavailable" };
    };
    load()
      .catch((): State => ({ kind: "error", error: "unavailable" }))
      .then((next) => {
        if (!controller.signal.aborted) setState(next);
      });
    return () => controller.abort();
  }, [attempt]);

  const close = useCallback(() => router.push("/"), [router]);

  if (state.kind === "ready") return <Stories stats={state.stats} onClose={close} />;
  if (state.kind === "loading") return <Loading login={login} />;

  const text = ERROR_TEXT[state.error];
  const mustEnter = state.error === "auth" || state.error === "not_found";
  const button = "min-h-12 border-2 border-current px-6 text-[17px] font-bold";
  return (
    <main className="grid min-h-dvh content-center bg-[#ffb5dc] px-5 py-10 text-[#3a0726]">
      <div role="alert" className="mx-auto w-full max-w-[520px]">
        <h1 className="display text-[clamp(2rem,7vw,3.2rem)]">{text.title}</h1>
        <p className="mt-4 text-[18px] leading-normal">{text.body}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          {mustEnter ? (
            <form action={enter}>
              <button type="submit" className={button}>
                Entrar com GitHub
              </button>
            </form>
          ) : (
            <button
              type="button"
              className={button}
              onClick={() => {
                setState({ kind: "loading" });
                setAttempt((n) => n + 1);
              }}
            >
              Tentar de novo
            </button>
          )}
          <a href="/" className="py-3 text-[17px] font-semibold underline underline-offset-4">
            Voltar ao início
          </a>
        </div>
      </div>
    </main>
  );
}

const SWAP_MS = 1900;

/** Enquanto o GitHub responde, os quadrados alternam entre o ano em grade e o avatar. */
function Loading({ login }: { login: string }) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const engine = new SquareEngine(el);
    let avatar = false;
    const draw = (animated: boolean) => {
      const [w, h] = [el.clientWidth, el.clientHeight];
      const picture = avatar
        ? identiconPicture(w, h, 365, login, "#ffe14d")
        : wafflePicture(w, h, 365, [{ value: 1, color: "#ffffff" }]);
      engine.show(picture.cells, animated);
    };
    const observer = new ResizeObserver(() => {
      engine.resize(el.clientWidth, el.clientHeight);
      draw(false);
    });
    observer.observe(el);
    const timer = reduced
      ? undefined
      : setInterval(() => {
          avatar = !avatar;
          draw(true);
        }, SWAP_MS);
    return () => {
      observer.disconnect();
      clearInterval(timer);
      engine.stop();
    };
  }, [login, reduced]);

  return (
    <main className="grid min-h-dvh content-center justify-items-center gap-8 bg-[#1e3bff] px-5 py-10 text-white">
      <canvas ref={canvas} aria-hidden className="aspect-square w-[min(300px,46dvh)]" />
      <div role="status" className="max-w-[30ch] text-center">
        <h1 className="display text-[clamp(1.8rem,7vw,2.8rem)]">
          Lendo o seu {retroYear(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)}
        </h1>
        <p className="mt-3 text-[17px] leading-normal">Quem tem muitos commits espera um pouco mais.</p>
      </div>
    </main>
  );
}
