"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { DEMO_NOW, DEMO_TIME_ZONE, demoYear, findPersona } from "@/lib/demo/personas";
import { computeStats } from "@/lib/stats/compute";
import { buildSlides } from "@/story/slides";
import { Home } from "./Home";
import { Stories } from "./Stories";

const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};

/** O hash escolhe a pessoa de exemplo (#noite), então cada demo tem um link próprio. */
export function DemoApp() {
  const slug = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");
  const slides = useMemo(() => {
    const persona = findPersona(slug);
    if (!persona) return null;
    return buildSlides(computeStats(demoYear(persona), { timeZone: DEMO_TIME_ZONE, now: DEMO_NOW }));
  }, [slug]);
  const close = useCallback(() => {
    window.location.hash = "inicio";
  }, []);

  return slides ? <Stories key={slug} slides={slides} note="Dados de exemplo" onClose={close} /> : <Home />;
}
