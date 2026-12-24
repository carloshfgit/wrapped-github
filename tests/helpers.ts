import type { ContributionLevel, OverviewUser, RawYear } from "@/lib/github/types";

type Collection = OverviewUser["contributionsCollection"];

export function repo(name: string, commits: number, language: string | null = null, isPrivate = false) {
  return {
    contributions: { totalCount: commits },
    repository: {
      name,
      nameWithOwner: `ana/${name}`,
      isPrivate,
      owner: { login: "ana" },
      primaryLanguage: language ? { name: language } : null,
    },
  };
}

export function rawYear(
  counts: Record<string, number> = {},
  { year = 2026, commitDates = [], ...collection }: { year?: number; commitDates?: string[] } & Partial<Collection> = {},
): RawYear {
  const level = (n: number): ContributionLevel => (n === 0 ? "NONE" : "SECOND_QUARTILE");
  return {
    year,
    commitDates,
    user: {
      id: "U_1",
      login: "ana",
      name: "Ana",
      avatarUrl: "",
      contributionsCollection: {
        totalCommitContributions: 0,
        totalPullRequestContributions: 0,
        totalPullRequestReviewContributions: 0,
        totalIssueContributions: 0,
        restrictedContributionsCount: 0,
        contributionCalendar: {
          totalContributions: Object.values(counts).reduce((a, b) => a + b, 0),
          weeks: [
            {
              contributionDays: Object.entries(counts).map(([date, n]) => ({
                date,
                contributionCount: n,
                contributionLevel: level(n),
              })),
            },
          ],
        },
        commitContributionsByRepository: [],
        popularPullRequestContribution: null,
        ...collection,
      },
    },
  };
}
