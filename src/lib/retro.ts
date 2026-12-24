import type { GitHubErrorKind } from "@/lib/github/client";
import { localDate } from "@/lib/stats/compute";

/** Em janeiro, a retrospectiva ainda é a do ano que acabou. */
export function retroYear(now: Date, timeZone: string): number {
  const [year, month] = localDate(now, timeZone).split("-").map(Number) as [number, number];
  return month === 1 ? year - 1 : year;
}

export function validTimeZone(value: string | null): string {
  if (!value) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return "UTC";
  }
}

export const ERROR_STATUS: Record<GitHubErrorKind, number> = {
  auth: 401,
  not_found: 404,
  rate_limit: 429,
  unavailable: 502,
};

export const ERROR_TEXT: Record<GitHubErrorKind, { title: string; body: string }> = {
  auth: { title: "Sua sessão terminou", body: "Entre de novo com o GitHub para ver a sua retrospectiva." },
  not_found: { title: "Não achamos o seu perfil", body: "O GitHub não encontrou a sua conta. Entre de novo para conferir." },
  rate_limit: { title: "O GitHub pediu uma pausa", body: "Foram muitas consultas em pouco tempo. Tente de novo em alguns minutos." },
  unavailable: { title: "O GitHub não respondeu", body: "Pode ser uma falha passageira. Tente de novo." },
};
