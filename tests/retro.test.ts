import { encode } from "next-auth/jwt";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/retrospectiva/route";
import { retroYear, validTimeZone } from "@/lib/retro";
import { wrap } from "@/story/card";
import { rawYear, repo } from "./helpers";

const SECRET = "segredo-so-de-teste";

async function request(session: Record<string, unknown> | null, { secure = false, query = "" } = {}) {
  const name = `${secure ? "__Secure-" : ""}authjs.session-token`;
  const headers = new Headers();
  if (session) headers.set("cookie", `${name}=${await encode({ token: session, secret: SECRET, salt: name })}`);
  return GET(new Request(`http://localhost/api/retrospectiva${query}`, { headers }));
}

describe("ano da retrospectiva", () => {
  it("em janeiro ainda é o ano anterior, no fuso da pessoa", () => {
    expect(retroYear(new Date("2026-12-24T12:00:00Z"), "UTC")).toBe(2026);
    expect(retroYear(new Date("2027-01-15T12:00:00Z"), "UTC")).toBe(2026);
    expect(retroYear(new Date("2027-02-01T01:00:00Z"), "America/Sao_Paulo")).toBe(2026);
    expect(retroYear(new Date("2027-02-01T12:00:00Z"), "UTC")).toBe(2027);
  });
  it("fuso inválido vira UTC", () => {
    expect(validTimeZone("Marte/Olimpo")).toBe("UTC");
    expect(validTimeZone(null)).toBe("UTC");
    expect(validTimeZone("America/Manaus")).toBe("America/Manaus");
  });
});

describe("GET /api/retrospectiva", () => {
  const session = { name: "ana", accessToken: "gh-teste" };
  beforeEach(() => vi.stubEnv("AUTH_SECRET", SECRET));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sem sessão, ou com cookie de outro segredo, responde 401 e não chama o GitHub", async () => {
    const fetchFn = vi.fn();
    vi.stubGlobal("fetch", fetchFn);
    expect((await request(null)).status).toBe(401);
    vi.stubEnv("AUTH_SECRET", "outro");
    expect((await request(session)).status).toBe(401);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it.each([false, true])("devolve as estatísticas sem o token e sem nomes privados (cookie seguro: %s)", async (secure) => {
    const { user } = rawYear({}, { commitContributionsByRepository: [repo("oculto", 9, "Go", true)] });
    const fetchFn = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ data: { user } }));
    vi.stubGlobal("fetch", fetchFn);
    const res = await request(session, { secure });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("private");
    expect(await res.text()).not.toMatch(/gh-teste|oculto/);
    expect(new Headers(fetchFn.mock.calls[0]![1].headers).get("authorization")).toBe("Bearer gh-teste");
  });

  it("token revogado no GitHub vira 401; limite vira 429", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 401 }));
    expect((await request(session)).status).toBe(401);
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 429 }));
    const res = await request(session);
    expect([res.status, await res.json()]).toEqual([429, { error: "rate_limit" }]);
  });
});

it("wrap quebra por palavra e nunca perde texto", () => {
  const lines = wrap((s) => s.length, "um texto comprido demais para uma linha", 12);
  expect(lines.join(" ")).toBe("um texto comprido demais para uma linha");
  expect(lines.every((l) => l.length <= 12)).toBe(true);
});
