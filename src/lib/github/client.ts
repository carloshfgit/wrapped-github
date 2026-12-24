import { COMMIT_DATES_QUERY, OVERVIEW_QUERY } from "./queries";
import type { OverviewUser, RawYear } from "./types";

const ENDPOINT = "https://api.github.com/graphql";
const MAX_REPOS_FOR_HOURS = 20;
const MAX_PAGES_PER_REPO = 5;
const CONCURRENCY = 5;

export type GitHubErrorKind = "auth" | "rate_limit" | "not_found" | "unavailable";

export class GitHubError extends Error {
  constructor(
    readonly kind: GitHubErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "GitHubError";
  }
}

interface GraphQLResponse<T> {
  data?: T | null;
  errors?: { type?: string; message: string }[];
}

async function request<T>(
  token: string,
  query: string,
  variables: Record<string, unknown>,
  fetchFn: typeof fetch,
): Promise<T> {
  let res: Response;
  try {
    res = await fetchFn(ENDPOINT, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        "user-agent": "retrospectiva-github",
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (cause) {
    throw new GitHubError("unavailable", `Falha de rede ao chamar o GitHub: ${String(cause)}`);
  }

  if (res.status === 401) throw new GitHubError("auth", "Token inválido ou expirado.");
  // O GitHub usa 403 ou 429 para os limites secundários.
  if (res.status === 403 || res.status === 429) {
    throw new GitHubError("rate_limit", "Limite de uso da API do GitHub atingido.");
  }
  if (!res.ok) throw new GitHubError("unavailable", `O GitHub respondeu ${res.status}.`);

  const body = (await res.json()) as GraphQLResponse<T>;
  const error = body.errors?.[0];
  if (error) {
    if (error.type === "RATE_LIMITED") throw new GitHubError("rate_limit", error.message);
    if (error.type === "NOT_FOUND") throw new GitHubError("not_found", error.message);
    throw new GitHubError("unavailable", error.message);
  }
  if (!body.data) throw new GitHubError("unavailable", "Resposta vazia do GitHub.");
  return body.data;
}

interface CommitDatesData {
  repository: {
    defaultBranchRef: {
      target: {
        history?: {
          nodes: ({ authoredDate: string } | null)[] | null;
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
        };
      } | null;
    } | null;
  } | null;
}

export interface FetchYearOptions {
  token: string;
  login: string;
  year: number;
  now?: Date;
  fetchFn?: typeof fetch;
}

export async function fetchYear({
  token,
  login,
  year,
  now = new Date(),
  fetchFn = fetch,
}: FetchYearOptions): Promise<RawYear> {
  const from = `${year}-01-01T00:00:00Z`;
  const endOfYear = new Date(`${year}-12-31T23:59:59Z`);
  const to = (now < endOfYear ? now : endOfYear).toISOString();

  const { user } = await request<{ user: OverviewUser | null }>(
    token,
    OVERVIEW_QUERY,
    { login, from, to },
    fetchFn,
  );
  if (!user) throw new GitHubError("not_found", `Usuário ${login} não encontrado.`);

  const repos = user.contributionsCollection.commitContributionsByRepository
    .filter((r) => !r.repository.isPrivate)
    .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)
    .slice(0, MAX_REPOS_FOR_HOURS)
    .map((r) => r.repository);

  const readRepo = async (repo: (typeof repos)[number]): Promise<string[]> => {
    const dates: string[] = [];
    let after: string | null = null;
    for (let page = 0; page < MAX_PAGES_PER_REPO; page++) {
      const data: CommitDatesData = await request<CommitDatesData>(
        token,
        COMMIT_DATES_QUERY,
        { owner: repo.owner.login, name: repo.name, author: user.id, since: from, until: to, after },
        fetchFn,
      );
      const history = data.repository?.defaultBranchRef?.target?.history;
      if (!history) break;
      for (const node of history.nodes ?? []) if (node) dates.push(node.authoredDate);
      if (!history.pageInfo.hasNextPage) break;
      after = history.pageInfo.endCursor;
    }
    return dates;
  };

  const commitDates: string[] = [];
  for (let i = 0; i < repos.length; i += CONCURRENCY) {
    const batch = await Promise.allSettled(repos.slice(i, i + CONCURRENCY).map(readRepo));
    for (const result of batch) {
      if (result.status === "fulfilled") {
        commitDates.push(...result.value);
      } else if (result.reason instanceof GitHubError && result.reason.kind === "auth") {
        throw result.reason;
      }
      // Um repositório que falhou só diminui a amostra de horários.
    }
  }

  return { year, user, commitDates };
}
