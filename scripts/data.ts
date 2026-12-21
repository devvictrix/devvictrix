export interface NpmPackageStat {
  name: string;
  version: string;
  downloadsLastYear: number;
  stars: number;
  summary: string;
}

export interface LanguageStat {
  name: string;
  color: string;
  bytes: number;
  percent: number;
}

export interface ContributionDay {
  date: string;
  count: number;
}

export interface YearlyStat {
  year: number;
  total: number;
}

export interface ProfileData {
  username: string;
  generatedAtIso: string;
  publicRepoCount: number;
  totalRepoCount: number;
  totalStars: number;
  totalCodeBytes: number;
  npmPackages: NpmPackageStat[];
  languages: LanguageStat[];
  commitsByHourUtc7: number[];
  commitsByWeekdayUtc7: number[];
  sampledCommitCount: number;
  recentWeeks: ContributionDay[][];
  yearlyTotals: YearlyStat[];
  allTimeContributions: number;
}

const USERNAME = "devvictrix";
const UTC_OFFSET_HOURS = 7;

const FEATURED_PACKAGES: ReadonlyArray<{ name: string; summary: string }> = [
  { name: "schema-env", summary: "Standard Schema env validator + async secrets" },
  { name: "batch-handler", summary: "Concurrency, retry & cancellation engine" },
  { name: "infer-args", summary: "Zero-dep strongly-typed CLI arg parser" },
];

function getAuthHeaders(): Record<string, string> {
  const token = process.env.METRICS_TOKEN || process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "devvictrix-profile-engine",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return (await res.json()) as T;
}

interface GraphQlResponse {
  data?: {
    user?: {
      createdAt: string;
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: number;
          weeks: Array<{
            contributionDays: Array<{ date: string; contributionCount: number }>;
          }>;
        };
      };
      repositories: {
        totalCount: number;
        nodes: Array<{
          name: string;
          isPrivate: boolean;
          stargazerCount: number;
          languages: {
            edges: Array<{ size: number; node: { name: string; color: string | null } }>;
          };
        }>;
      };
      [yearAlias: string]: unknown;
    };
  };
  errors?: Array<{ message: string }>;
}

async function fetchGitHubGraphQl(currentYear: number): Promise<NonNullable<NonNullable<GraphQlResponse["data"]>["user"]>> {
  const years = Array.from({ length: currentYear - 2023 + 1 }, (_, i) => 2023 + i);
  const yearFragments = years
    .map(
      (y) =>
        `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") { contributionCalendar { totalContributions } }`,
    )
    .join("\n      ");

  const query = `
    query($login: String!) {
      user(login: $login) {
        createdAt
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays { date contributionCount }
            }
          }
        }
        ${yearFragments}
        repositories(first: 50, ownerAffiliations: OWNER, isFork: false) {
          totalCount
          nodes {
            name
            isPrivate
            stargazerCount
            languages(first: 6, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node { name color }
              }
            }
          }
        }
      }
    }
  `;

  const payload = await fetchJson<GraphQlResponse>("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      ...getAuthHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
  });

  if (payload.errors?.length) {
    throw new Error(`GraphQL error: ${payload.errors.map((e) => e.message).join("; ")}`);
  }
  if (!payload.data?.user) {
    throw new Error("GitHub GraphQL returned empty user data");
  }
  return payload.data.user;
}

async function fetchNpmPackage(
  pkg: { name: string; summary: string },
  stars: number,
): Promise<NpmPackageStat> {
  const [downloadsRes, metaRes] = await Promise.allSettled([
    fetchJson<{ downloads: number }>(
      `https://api.npmjs.org/downloads/point/last-year/${encodeURIComponent(pkg.name)}`,
    ),
    fetchJson<{ version: string }>(
      `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}/latest`,
    ),
  ]);

  return {
    name: pkg.name,
    summary: pkg.summary,
    stars,
    downloadsLastYear:
      downloadsRes.status === "fulfilled" ? downloadsRes.value.downloads : 0,
    version: metaRes.status === "fulfilled" ? metaRes.value.version : "latest",
  };
}

interface CommitItem {
  commit?: { author?: { date?: string } };
}

async function fetchCommitRhythm(publicRepoNames: string[]): Promise<{
  byHour: number[];
  byWeekday: number[];
  total: number;
}> {
  const byHour = Array.from({ length: 24 }, () => 0);
  const byWeekday = Array.from({ length: 7 }, () => 0);
  let total = 0;

  const headers = getAuthHeaders();
  const responses = await Promise.allSettled(
    publicRepoNames.map((repo) =>
      fetchJson<CommitItem[]>(
        `https://api.github.com/repos/${USERNAME}/${encodeURIComponent(repo)}/commits?per_page=100`,
        { headers },
      ),
    ),
  );

  for (const res of responses) {
    if (res.status !== "fulfilled") continue;
    for (const item of res.value) {
      const rawDate = item.commit?.author?.date;
      if (!rawDate) continue;
      const ms = Date.parse(rawDate);
      if (Number.isNaN(ms)) continue;
      const local = new Date(ms + UTC_OFFSET_HOURS * 3_600_000);
      byHour[local.getUTCHours()] += 1;
      byWeekday[local.getUTCDay()] += 1;
      total += 1;
    }
  }

  return { byHour, byWeekday, total };
}

export async function collectProfileData(): Promise<ProfileData> {
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const user = await fetchGitHubGraphQl(currentYear);

  const repos = user.repositories.nodes;
  const publicRepos = repos.filter((r) => !r.isPrivate);
  const starsByRepo = new Map(repos.map((r) => [r.name, r.stargazerCount]));

  const langTotals = new Map<string, { bytes: number; color: string }>();
  let totalCodeBytes = 0;
  let totalStars = 0;

  for (const repo of repos) {
    totalStars += repo.stargazerCount;
    for (const edge of repo.languages.edges) {
      totalCodeBytes += edge.size;
      const prev = langTotals.get(edge.node.name);
      langTotals.set(edge.node.name, {
        bytes: (prev?.bytes ?? 0) + edge.size,
        color: edge.node.color || "#8b949e",
      });
    }
  }

  const sortedLangs = [...langTotals.entries()].sort((a, b) => b[1].bytes - a[1].bytes);
  const topLangs = sortedLangs.slice(0, 3);
  const otherBytes = sortedLangs.slice(3).reduce((sum, [, v]) => sum + v.bytes, 0);

  const languages: LanguageStat[] = topLangs.map(([name, info]) => ({
    name,
    color: info.color,
    bytes: info.bytes,
    percent: totalCodeBytes > 0 ? (info.bytes / totalCodeBytes) * 100 : 0,
  }));
  if (otherBytes > 0 && totalCodeBytes > 0) {
    languages.push({
      name: "Other",
      color: "#8b949e",
      bytes: otherBytes,
      percent: (otherBytes / totalCodeBytes) * 100,
    });
  }

  const [npmPackages, rhythm] = await Promise.all([
    Promise.all(
      FEATURED_PACKAGES.map((pkg) =>
        fetchNpmPackage(pkg, starsByRepo.get(pkg.name) ?? 0),
      ),
    ),
    fetchCommitRhythm(publicRepos.map((r) => r.name)),
  ]);

  const allWeeks = user.contributionsCollection.contributionCalendar.weeks.map((w) =>
    w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })),
  );
  const recentWeeks = allWeeks.slice(-18);

  const years = Array.from({ length: currentYear - 2023 + 1 }, (_, i) => 2023 + i);
  const yearlyTotals: YearlyStat[] = years.map((year) => {
    const bucket = user[`y${year}`] as
      | { contributionCalendar?: { totalContributions?: number } }
      | undefined;
    return {
      year,
      total: bucket?.contributionCalendar?.totalContributions ?? 0,
    };
  });

  const allTimeContributions = yearlyTotals.reduce((acc, y) => acc + y.total, 0);

  return {
    username: USERNAME,
    generatedAtIso: now.toISOString(),
    publicRepoCount: publicRepos.length,
    totalRepoCount: user.repositories.totalCount,
    totalStars,
    totalCodeBytes,
    npmPackages,
    languages,
    commitsByHourUtc7: rhythm.byHour,
    commitsByWeekdayUtc7: rhythm.byWeekday,
    sampledCommitCount: rhythm.total,
    recentWeeks,
    yearlyTotals,
    allTimeContributions,
  };
}
