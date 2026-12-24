import type { ContributionLevel, RawYear } from "@/lib/github/types";
import { findAchievements } from "./achievements";
import { pickArchetype } from "./archetype";
import type { DayStat, YearStats } from "./types";

const LEVELS: Record<ContributionLevel, 0 | 1 | 2 | 3 | 4> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const DAY_MS = 86_400_000;

export interface ComputeOptions {
  /** Fuso IANA de quem está vendo; define o slide de horários. */
  timeZone: string;
  now: Date;
}

/** AAAA-MM-DD de um instante no fuso pedido. */
export function localDate(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function buildDays(raw: RawYear, today: string): DayStat[] {
  const byDate = new Map(
    raw.user.contributionsCollection.contributionCalendar.weeks
      .flatMap((w) => w.contributionDays)
      .map((d) => [d.date, d] as const),
  );
  const days: DayStat[] = [];
  const end = Date.UTC(raw.year + 1, 0, 1);
  for (let t = Date.UTC(raw.year, 0, 1); t < end; t += DAY_MS) {
    const date = new Date(t).toISOString().slice(0, 10);
    const day = byDate.get(date);
    const count = day?.contributionCount ?? 0;
    days.push({
      date,
      count,
      level: date > today && count === 0 ? null : day ? LEVELS[day.contributionLevel] : 0,
    });
  }
  return days;
}

function longestStreak(days: DayStat[]): YearStats["streak"] {
  let best: YearStats["streak"] = null;
  let start = 0;
  let length = 0;
  days.forEach((day, i) => {
    if (day.count === 0) {
      length = 0;
      return;
    }
    if (length === 0) start = i;
    length++;
    if (length > (best?.length ?? 0)) best = { length, start: days[start]!.date, end: day.date };
  });
  return best;
}

function hourCounts(commitDates: string[], timeZone: string): YearStats["hours"] {
  const format = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" });
  const counts = Array<number>(24).fill(0);
  let sample = 0;
  for (const iso of commitDates) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) continue;
    const hour = Number(format.format(date)) % 24;
    counts[hour]!++;
    sample++;
  }
  if (sample === 0) return null;
  return { counts, peak: counts.indexOf(Math.max(...counts)), sample };
}

export function computeStats(raw: RawYear, { timeZone, now }: ComputeOptions): YearStats {
  const { user } = raw;
  const c = user.contributionsCollection;
  const days = buildDays(raw, localDate(now, timeZone));
  const active = days.filter((d) => d.count > 0);

  const months = Array<number>(12).fill(0);
  for (const d of active) months[Number(d.date.slice(5, 7)) - 1]! += d.count;
  const monthMax = Math.max(...months);

  // Nomes de repositórios privados nunca chegam aos slides, porque o card é feito para ser postado.
  const repos = c.commitContributionsByRepository
    .filter((r) => !r.repository.isPrivate && r.contributions.totalCount > 0)
    .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount);

  const byLanguage = new Map<string, { name: string; commits: number }>();
  for (const { repository, contributions } of repos) {
    const lang = repository.primaryLanguage;
    if (!lang) continue;
    const entry = byLanguage.get(lang.name) ?? { name: lang.name, commits: 0 };
    entry.commits += contributions.totalCount;
    byLanguage.set(lang.name, entry);
  }
  const languageTotal = [...byLanguage.values()].reduce((sum, l) => sum + l.commits, 0);

  const popular = c.popularPullRequestContribution?.pullRequest;

  const stats: Omit<YearStats, "archetype" | "achievements"> = {
    year: raw.year,
    user: { login: user.login, name: user.name?.trim() || user.login, avatarUrl: user.avatarUrl || null },
    days,
    total: c.contributionCalendar.totalContributions,
    commits: c.totalCommitContributions,
    restricted: c.restrictedContributionsCount,
    activeDays: active.length,
    bestDay: active.reduce<DayStat | null>((best, d) => (d.count > (best?.count ?? 0) ? d : best), null),
    months,
    bestMonth: monthMax > 0 ? { month: months.indexOf(monthMax), count: monthMax } : null,
    streak: longestStreak(days),
    repos: repos.slice(0, 5).map((r) => ({
      name: r.repository.name,
      owner: r.repository.owner.login,
      commits: r.contributions.totalCount,
    })),
    repoCount: repos.length,
    languages: [...byLanguage.values()]
      .sort((a, b) => b.commits - a.commits)
      .map((l) => ({ ...l, share: l.commits / languageTotal })),
    hours: hourCounts(raw.commitDates, timeZone),
    collaboration: {
      pullRequests: c.totalPullRequestContributions,
      reviews: c.totalPullRequestReviewContributions,
      issues: c.totalIssueContributions,
    },
    popularPullRequest:
      popular && !popular.repository.isPrivate && popular.comments.totalCount > 0
        ? {
            title: popular.title,
            repo: popular.repository.nameWithOwner,
            comments: popular.comments.totalCount,
          }
        : null,
  };

  return { ...stats, archetype: pickArchetype(stats), achievements: findAchievements(stats) };
}
