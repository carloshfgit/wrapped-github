import { describe, expect, it, vi } from "vitest";
import { fetchYear } from "@/lib/github/client";
import { rawYear, repo } from "./helpers";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const page = (dates: string[], next: string | null) => ({
  data: {
    repository: {
      defaultBranchRef: {
        target: {
          history: {
            nodes: dates.map((authoredDate) => ({ authoredDate })),
            pageInfo: { hasNextPage: next !== null, endCursor: next },
          },
        },
      },
    },
  },
});
const call = (fetchFn: unknown, now = new Date("2026-12-24T12:00:00Z")) =>
  fetchYear({ token: "t", login: "ana", year: 2026, now, fetchFn: fetchFn as typeof fetch });

describe("fetchYear", () => {
  it("pagina os commits, ignora repos privados e tolera um repo com falha", async () => {
    const user = rawYear({}, {
      commitContributionsByRepository: [repo("a", 150), repo("quebrado", 9), repo("segredo", 99, null, true)],
    }).user;
    const asked: string[] = [];
    const fetchFn = vi.fn(async (_url: string, init: RequestInit) => {
      const { variables } = JSON.parse(String(init.body));
      if (variables.login) return json({ data: { user } });
      asked.push(variables.name);
      if (variables.name === "quebrado") return json({ errors: [{ message: "timeout" }] });
      return json(variables.after ? page(["2026-02-01T00:00:00Z"], null) : page(["2026-01-01T00:00:00Z"], "c1"));
    });
    const raw = await call(fetchFn);
    expect(raw.commitDates).toEqual(["2026-01-01T00:00:00Z", "2026-02-01T00:00:00Z"]);
    expect(asked).not.toContain("segredo");
  });

  it("com o ano em andamento, consulta só até agora", async () => {
    const fetchFn = vi.fn(async (_url: string, _init: RequestInit) => json({ data: { user: rawYear().user } }));
    await call(fetchFn);
    const { variables } = JSON.parse(String(fetchFn.mock.calls[0]![1].body));
    expect(variables).toMatchObject({ from: "2026-01-01T00:00:00Z", to: "2026-12-24T12:00:00.000Z" });
  });

  it.each([
    ["auth", () => json({}, 401)],
    ["rate_limit", () => json({}, 403)],
    ["rate_limit", () => json({ errors: [{ type: "RATE_LIMITED", message: "x" }] })],
    ["not_found", () => json({ data: { user: null }, errors: [{ type: "NOT_FOUND", message: "x" }] })],
    ["unavailable", () => json({}, 502)],
  ])("traduz a falha para %s", async (kind, respond) => {
    await expect(call(async () => respond())).rejects.toMatchObject({ kind });
  });
});
