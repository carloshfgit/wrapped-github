"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { DEMO_NOW, DEMO_TIME_ZONE, demoYear, findPersona } from "@/lib/demo/personas";
import { computeStats } from "@/lib/stats/compute";
import type { SaveFile } from "./CardDialog";
import { type Account, Home } from "./Home";
import { Stories } from "./Stories";

const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};

/** O hash escolhe a pessoa de exemplo (#noite), então cada demo tem um link próprio. */
export function DemoApp({ account, saveFile }: { account?: Account; saveFile?: SaveFile }) {
  const slug = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");
  const stats = useMemo(() => {
    const persona = findPersona(slug);
    if (!persona) return null;
    return computeStats(demoYear(persona), { timeZone: DEMO_TIME_ZONE, now: DEMO_NOW });
  }, [slug]);
  const close = useCallback(() => {
    window.location.hash = "inicio";
  }, []);

  return stats ? (
    <Stories key={slug} stats={stats} note="Dados de exemplo" saveFile={saveFile} onClose={close} />
  ) : (
    <Home account={account} />
  );
}
