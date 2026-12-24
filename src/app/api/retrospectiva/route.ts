import { getToken } from "next-auth/jwt";
import { fetchYear, GitHubError, type GitHubErrorKind } from "@/lib/github/client";
import { ERROR_STATUS, retroYear, validTimeZone } from "@/lib/retro";
import { computeStats } from "@/lib/stats/compute";

export const maxDuration = 60;

const fail = (kind: GitHubErrorKind) =>
  Response.json({ error: kind }, { status: ERROR_STATUS[kind], headers: { "cache-control": "no-store" } });

export async function GET(request: Request) {
  const secureCookie = (request.headers.get("cookie") ?? "").includes("__Secure-authjs.session-token");
  const session = await getToken({ req: request, secret: process.env.AUTH_SECRET ?? "", secureCookie });
  const { accessToken, name: login } = session ?? {};
  if (typeof accessToken !== "string" || !login) return fail("auth");

  const timeZone = validTimeZone(new URL(request.url).searchParams.get("fuso"));
  const now = new Date();
  try {
    const raw = await fetchYear({ token: accessToken, login, year: retroYear(now, timeZone), now });
    return Response.json(computeStats(raw, { timeZone, now }), {
      // Guarda só no navegador da pessoa; o servidor não armazena nada.
      headers: { "cache-control": "private, max-age=600", vary: "Cookie" },
    });
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
    console.error("Falha ao montar a retrospectiva:", error.kind, error.message);
    return fail(error.kind);
  }
}
