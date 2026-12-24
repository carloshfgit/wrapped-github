import { validate } from "@octokit/graphql-schema";
import { describe, expect, it } from "vitest";
import { COMMIT_DATES_QUERY, OVERVIEW_QUERY } from "@/lib/github/queries";

describe("consultas contra o schema público do GitHub", () => {
  it.each([
    ["Overview", OVERVIEW_QUERY],
    ["CommitDates", COMMIT_DATES_QUERY],
  ])("%s é válida", (_name, query) => {
    expect(validate(query)).toEqual([]);
  });

  it("o validador pega um campo inexistente", () => {
    expect(validate("{ viewer { naoExiste } }").length).toBeGreaterThan(0);
  });
});
