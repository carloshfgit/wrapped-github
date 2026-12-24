export type ContributionLevel =
  | "NONE"
  | "FIRST_QUARTILE"
  | "SECOND_QUARTILE"
  | "THIRD_QUARTILE"
  | "FOURTH_QUARTILE";

export interface OverviewUser {
  id: string;
  login: string;
  name: string | null;
  avatarUrl: string;
  contributionsCollection: {
    totalCommitContributions: number;
    totalPullRequestContributions: number;
    totalPullRequestReviewContributions: number;
    totalIssueContributions: number;
    restrictedContributionsCount: number;
    contributionCalendar: {
      totalContributions: number;
      weeks: {
        contributionDays: {
          /** AAAA-MM-DD */
          date: string;
          contributionCount: number;
          contributionLevel: ContributionLevel;
        }[];
      }[];
    };
    commitContributionsByRepository: {
      contributions: { totalCount: number };
      repository: {
        name: string;
        nameWithOwner: string;
        isPrivate: boolean;
        owner: { login: string };
        primaryLanguage: { name: string } | null;
      };
    }[];
    popularPullRequestContribution: {
      pullRequest: {
        title: string;
        url: string;
        comments: { totalCount: number };
        repository: { nameWithOwner: string; isPrivate: boolean };
      };
    } | null;
  };
}

/** Tudo o que o cálculo precisa. O modo demo gera este mesmo formato. */
export interface RawYear {
  year: number;
  user: OverviewUser;
  /** Instantes ISO dos commits lidos (amostra dos repositórios mais ativos). */
  commitDates: string[];
}
