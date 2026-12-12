import { GoogleGenAI, Type } from '@google/genai'
import { ensureSchema, getDb } from '../shared/db'
import type { Config } from '@netlify/functions'
import { deriveHeroStats } from '../shared/hero-stats'

export const config: Config = {
  path: '/api/unwrap',
}

interface UnwrapRequest {
  username?: string
  refresh?: boolean
  forceRefresh?: boolean
}

interface GitHubUser {
  login: string
  name: string | null
  avatar_url: string
  public_repos: number
  followers: number
}

interface GitHubRepo {
  language: string | null
  pushed_at: string
  stargazers_count: number
}

interface GitHubEvent {
  type: string
  created_at: string
  payload?: {
    size?: number
    commits?: unknown[]
  }
}

interface AiNarrative {
  epithet: string
  roast: string
  prophecy_2027: string
}

function clampStat(val: number): number {
  const n = Math.round(Number(val) || 65)
  return Math.max(45, Math.min(99, n))
}

function heroClassFor(topLanguage: string): string {
  const map: Record<string, string> = {
    TypeScript: 'Deploy Paladin',
    JavaScript: 'React Arcanist',
    Python: 'Chronomancer',
    C: 'Kernel Warden',
    'C++': 'Obsidian Sentinel',
    Rust: 'Obsidian Sentinel',
    Go: 'Cloud Ranger',
    Ruby: 'Crimson Duelist',
    Swift: 'Techno Ranger',
    Kotlin: 'Techno Ranger',
    Shell: 'Mecha Pilot',
    HTML: 'Interface Bard',
    CSS: 'Interface Bard',
  }
  return map[topLanguage] ?? `${topLanguage} Vanguard`
}

function deriveHeroFlavor(
  topLanguage: string,
  commits: number,
  publicRepos: number,
  followers: number,
  level: number
) {
  const seed = (topLanguage.length * 17 + commits + level) % 1000
  const weaponTypes = ['Blade', 'Staff', 'Hammer', 'Daggers', 'Cannon']
  return {
    hero_class: heroClassFor(topLanguage),
    signature_weapon: `${topLanguage} ${weaponTypes[seed % weaponTypes.length]} of Mainline`,
    attack: clampStat(58 + (commits % 32) + (level % 9)),
    defense: clampStat(54 + (publicRepos % 30) + (followers % 13)),
    speed: clampStat(60 + (commits % 24) + (seed % 15)),
  }
}

function localNarrative(
  username: string,
  topLanguage: string,
  commits: number,
  streak: number,
  bestMonth: string,
  publicRepos: number
): AiNarrative {
  return {
    epithet: `${topLanguage} ${streak >= 21 ? 'Streakkeeper' : 'Wayfarer'} of ${bestMonth}`,
    roast: `@${username} shipped ${commits.toLocaleString()} commits across ${publicRepos} repos, then called a ${streak}-day run "just a warm-up." The ${bestMonth} surge was real; the sleep schedule was not.`,
    prophecy_2027: `In 2027, @${username} will turn ${topLanguage} into a household spell and finally close the tab labeled "quick fix."`,
  }
}

function computeMetrics(
  user: GitHubUser,
  repos: GitHubRepo[],
  events: GitHubEvent[]
) {
  const langCounts: Record<string, number> = {}
  let totalStars = 0
  for (const repo of repos) {
    totalStars += repo.stargazers_count || 0
    if (repo.language) {
      langCounts[repo.language] = (langCounts[repo.language] || 0) + 1
    }
  }

  const rankedLanguages = Object.entries(langCounts).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  )
  const fallbackLanguages = [
    'TypeScript',
    'Python',
    'Rust',
    'Go',
    'JavaScript',
    'C',
  ]
  const topLanguage =
    rankedLanguages[0]?.[0] ??
    fallbackLanguages[
      hashString(user.login.toLowerCase()) % fallbackLanguages.length
    ]

  let pushCommits = 0
  for (const ev of events) {
    if (ev.type === 'PushEvent' && ev.created_at?.startsWith('2026')) {
      pushCommits += ev.payload?.size || ev.payload?.commits?.length || 1
    }
  }

  const repos2026 = repos.filter((r) => r.pushed_at?.startsWith('2026')).length
  const commits2026 = Math.max(
    pushCommits + repos2026 * 12,
    user.public_repos * 4 + 24
  )

  const xp =
    commits2026 * 15 +
    user.public_repos * 40 +
    user.followers * 12 +
    totalStars * 8
  const level = Math.max(1, Math.min(99, Math.floor(Math.sqrt(xp / 45)) + 1))

  return {
    commits_2026: commits2026,
    top_language: topLanguage,
    xp,
    level,
    total_stars: totalStars,
  }
}

interface ContributionDay {
  date: string
  count: number
  level: number
}

type ContributionWeek = ContributionDay[]

const CONTRIBUTION_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const CONTRIBUTION_START = new Date(Date.UTC(2025, 11, 28))

function hashString(text: string): number {
  let hash = 0
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 100000
  }
  return hash
}

function contributionDate(week: number, day: number): Date {
  const date = new Date(CONTRIBUTION_START)
  date.setUTCDate(date.getUTCDate() + week * 7 + day)
  return date
}

function levelForCount(count: number, max: number): number {
  if (count <= 0) return 0
  const ratio = count / Math.max(1, max)
  if (ratio <= 0.25) return 1
  if (ratio <= 0.5) return 2
  if (ratio <= 0.75) return 3
  return 4
}

function buildContributionWeeks(
  dayMap: Map<string, { count: number; level: number }>
): ContributionWeek[] {
  const weeks: ContributionWeek[] = []
  for (let week = 0; week < 53; week += 1) {
    const days: ContributionDay[] = []
    for (let day = 0; day < 7; day += 1) {
      const key = contributionDate(week, day).toISOString().slice(0, 10)
      const entry = dayMap.get(key)
      days.push({ date: key, count: entry?.count ?? 0, level: entry?.level ?? 0 })
    }
    weeks.push(days)
  }
  while (
    weeks.length > 52 &&
    weeks[weeks.length - 1].every((day) => !day.date.startsWith('2026'))
  ) {
    weeks.pop()
  }
  return weeks
}

function bestMonthFromWeeks(weeks: ContributionWeek[]): string {
  const totals = Array.from({ length: 12 }, () => 0)
  for (const week of weeks) {
    for (const day of week) {
      if (!day.date.startsWith('2026')) continue
      const month = new Date(`${day.date}T00:00:00Z`).getUTCMonth()
      totals[month] += day.count
    }
  }
  let best = 0
  for (let month = 1; month < 12; month += 1) {
    if (totals[month] > totals[best]) best = month
  }
  return CONTRIBUTION_MONTHS[best]
}

function fallbackContributionWeeks(
  username: string,
  commits: number,
  streak: number,
  bestMonth: string
): ContributionWeek[] {
  const seed = hashString(username)
  const bestIndex = Math.max(0, CONTRIBUTION_MONTHS.indexOf(bestMonth))
  const dayMap = new Map<string, { count: number; level: number }>()

  for (let week = 0; week < 53; week += 1) {
    for (let day = 0; day < 7; day += 1) {
      const key = contributionDate(week, day).toISOString().slice(0, 10)
      if (!key.startsWith('2026')) {
        dayMap.set(key, { count: 0, level: 0 })
        continue
      }
      const weekend = day === 0 || day === 6
      const distance = Math.abs(week - bestIndex * 4.33)
      const seasonal = 0.55 + 0.45 * Math.max(0, Math.cos((distance / 52) * Math.PI * 2))
      const noise = 0.35 + (((week * 13 + day * 7 + seed) % 11) / 10)
      const count = Math.max(
        0,
        Math.round((commits / 180) * (weekend ? 0.35 : 1) * seasonal * noise)
      )
      const level = count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 11 ? 3 : 4
      dayMap.set(key, { count, level })
    }
  }

  const streakStart = new Date(Date.UTC(2026, (bestIndex + 9) % 12, 3))
  for (let index = 0; index < Math.max(3, streak); index += 1) {
    const date = new Date(streakStart)
    date.setUTCDate(date.getUTCDate() + index)
    const key = date.toISOString().slice(0, 10)
    const existing = dayMap.get(key)
    if (existing) {
      dayMap.set(key, {
        count: Math.max(3, existing.count),
        level: Math.max(2, existing.level),
      })
    }
  }

  return buildContributionWeeks(dayMap)
}

function parseContributionHtml(html: string): ContributionWeek[] {
  const counts = new Map<string, number>()
  const tooltipRegex =
    /<tool-tip[^>]*for="([^"]+)"[^>]*>(\d+) contributions? on [^<]*<\/tool-tip>/g
  let tooltip: RegExpExecArray | null
  while ((tooltip = tooltipRegex.exec(html))) {
    counts.set(tooltip[1], Number(tooltip[2]))
  }

  const dayMap = new Map<string, { count: number; level: number }>()
  const cellRegex = /<td[^>]*>/g
  let cell: RegExpExecArray | null
  while ((cell = cellRegex.exec(html))) {
    const tag = cell[0]
    const date = tag.match(/data-date="([^"]+)"/)?.[1]
    if (!date || !date.startsWith('2026')) continue
    const id = tag.match(/id="([^"]+)"/)?.[1] ?? ''
    const level = Number(tag.match(/data-level="([^"]+)"/)?.[1] ?? 0)
    const count = counts.get(id) ?? (level === 0 ? 0 : level * 4)
    dayMap.set(date, { count, level })
  }

  return buildContributionWeeks(dayMap)
}

async function fetchContributionGraphQL(
  username: string
): Promise<ContributionWeek[] | null> {
  const token = process.env.GITHUB_TOKEN
  if (!token) return null
  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'GitMyth-2026',
      },
      body: JSON.stringify({
        query: `query($login:String!){ user(login:$login){ contributionsCollection(from:"2026-01-01T00:00:00Z", to:"2026-12-31T23:59:59Z"){ contributionCalendar{ weeks{ contributionDays{ date contributionCount } } } } } }`,
        variables: { login: username },
      }),
    })
    if (!res.ok) return null
    const payload = (await res.json()) as {
      data?: {
        user?: {
          contributionsCollection?: {
            contributionCalendar?: {
              weeks?: { contributionDays: { date: string; contributionCount: number }[] }[]
            }
          }
        }
      }
    }
    const weeks =
      payload.data?.user?.contributionsCollection?.contributionCalendar?.weeks
    if (!weeks || weeks.length === 0) return null
    const max = Math.max(
      1,
      ...weeks.flatMap((week) =>
        week.contributionDays.map((day) => day.contributionCount)
      )
    )
    return weeks.map((week) =>
      week.contributionDays.map((day) => ({
        date: day.date,
        count: day.contributionCount,
        level: levelForCount(day.contributionCount, max),
      }))
    )
  } catch {
    return null
  }
}

async function fetchContributionHtml(
  username: string
): Promise<ContributionWeek[] | null> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    const res = await fetch(
      `https://github.com/users/${encodeURIComponent(username)}/contributions?from=2026-01-01&to=2026-12-31`,
      {
        headers: {
          'User-Agent': 'GitMyth-2026',
          Accept: 'text/html',
        },
        signal: controller.signal,
      }
    )
    clearTimeout(timer)
    if (!res.ok) return null
    const weeks = parseContributionHtml(await res.text())
    const total = weeks
      .flat()
      .reduce((sum, day) => sum + (day.date.startsWith('2026') ? day.count : 0), 0)
    return total > 0 ? weeks : null
  } catch {
    return null
  }
}

function parseStoredWeeks(value: unknown): ContributionWeek[] | null {
  if (typeof value !== 'string' || !value) return null
  try {
    const parsed = JSON.parse(value) as ContributionWeek[]
    if (!Array.isArray(parsed) || parsed.length === 0) return null
    if (!Array.isArray(parsed[0]) || parsed[0].length !== 7) return null
    return parsed
  } catch {
    return null
  }
}

async function fetchGitHubJson<T>(url: string): Promise<{ data?: T; status: number; error?: string }> {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github.v3+json',
      'User-Agent': 'GitMyth-2026',
    },
  })

  if (res.status === 404) {
    return { status: 404, error: 'GitHub user not found.' }
  }
  if (res.status === 403 || res.status === 429) {
    return {
      status: 429,
      error: 'GitHub API rate limit reached. Please try again in a minute.',
    }
  }
  if (!res.ok) {
    return {
      status: res.status,
      error: `GitHub API error (${res.status}).`,
    }
  }

  const data = (await res.json()) as T
  return { status: 200, data }
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 })
  }

  try {
    const body = (await req.json()) as UnwrapRequest
    const rawUsername = (body.username || '').trim().replace(/^@/, '').toLowerCase()
    const refresh = Boolean(body.refresh || body.forceRefresh)

    if (!rawUsername) {
      return Response.json({ error: 'GitHub username is required.' }, { status: 400 })
    }

    const GITHUB_USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i
    if (!GITHUB_USERNAME.test(rawUsername)) {
      return Response.json(
        { error: `Enter a valid GitHub username.` },
        { status: 400 }
      )
    }

    const db = getDb()
    await ensureSchema(db)

    if (!refresh) {
      const existing = await db.sql`
        SELECT * FROM developers WHERE username = ${rawUsername} LIMIT 1
      `
      if (existing.length > 0) {
        const row = existing[0] as Record<string, unknown>
        const derived = deriveHeroStats({
          username: String(row.username ?? rawUsername),
          commits2026: Number(row.commits_2026) || 0,
          publicRepos: Number(row.public_repos) || 0,
          followers: Number(row.followers) || 0,
        })
        const extra = {
          ...derived,
          longest_streak:
            Number(row.longest_streak) || derived.longest_streak,
          best_month:
            typeof row.best_month === 'string' && row.best_month
              ? row.best_month
              : derived.best_month,
        }
        const storedWeeks = parseStoredWeeks(row.contribution_json)
        const contributionWeeks =
          storedWeeks ??
          fallbackContributionWeeks(
            String(row.username ?? rawUsername),
            Number(row.commits_2026) || 0,
            extra.longest_streak,
            extra.best_month
          )
        return Response.json({
          source: 'netlify-database-cache',
          hero: { ...row, ...extra, contribution_weeks: contributionWeeks },
        })
      }
    }

    const userRes = await fetchGitHubJson<GitHubUser>(
      `https://api.github.com/users/${encodeURIComponent(rawUsername)}`
    )
    if (userRes.error || !userRes.data) {
      return Response.json({ error: userRes.error }, { status: userRes.status })
    }

    const [reposRes, eventsRes] = await Promise.all([
      fetchGitHubJson<GitHubRepo[]>(
        `https://api.github.com/users/${encodeURIComponent(rawUsername)}/repos?per_page=100&sort=pushed`
      ),
      fetchGitHubJson<GitHubEvent[]>(
        `https://api.github.com/users/${encodeURIComponent(rawUsername)}/events/public?per_page=100`
      ),
    ])

    const ghUser = userRes.data
    const repos = reposRes.data || []
    const events = eventsRes.data || []
    const metrics = computeMetrics(ghUser, repos, events)
    const eventDates = events
      .filter((event) => event.created_at?.startsWith('2026'))
      .map((event) => event.created_at.slice(0, 10))
    const derivedStats = deriveHeroStats({
      username: ghUser.login.toLowerCase(),
      commits2026: metrics.commits_2026,
      stars: metrics.total_stars,
      publicRepos: ghUser.public_repos,
      followers: ghUser.followers,
      eventDates,
    })
    const contributionWeeks =
      (await fetchContributionGraphQL(ghUser.login)) ??
      (await fetchContributionHtml(ghUser.login)) ??
      fallbackContributionWeeks(
        ghUser.login.toLowerCase(),
        metrics.commits_2026,
        derivedStats.longest_streak,
        derivedStats.best_month
      )
    const heroStats = {
      ...derivedStats,
      best_month: bestMonthFromWeeks(contributionWeeks),
    }

    const ai = new GoogleGenAI({})
    const fallbackNarrative = localNarrative(
      ghUser.login.toLowerCase(),
      metrics.top_language,
      metrics.commits_2026,
      heroStats.longest_streak,
      heroStats.best_month,
      ghUser.public_repos
    )
    const flavor = deriveHeroFlavor(
      metrics.top_language,
      metrics.commits_2026,
      ghUser.public_repos,
      ghUser.followers,
      metrics.level
    )

    const prompt = `You are the GitMyth 2026 RPG narrator. Using ONLY these real GitHub stats, return compact JSON with keys "epithet" (2-5 word epic title), "roast" (1-2 playful sentences), and "prophecy_2027" (1 bold sentence).
Developer: @${ghUser.login}
Top language: ${metrics.top_language}
2026 commits: ${metrics.commits_2026}
Longest streak: ${heroStats.longest_streak} days
Best month: ${heroStats.best_month}
Public repos: ${ghUser.public_repos}
Followers: ${ghUser.followers}
Level: ${metrics.level}
Use the exact top language (${metrics.top_language}) and exact peak month (${heroStats.best_month}) provided—never invent a different month or programming language.`

    let narrative: AiNarrative = fallbackNarrative
    let modelsUsed: string[] = ['local-stats']
    let responseSource = 'local-stats-fallback'
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 4500)

    try {
      const aiRes = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          maxOutputTokens: 220,
          abortSignal: controller.signal,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              epithet: { type: Type.STRING },
              roast: { type: Type.STRING },
              prophecy_2027: { type: Type.STRING },
            },
            required: ['epithet', 'roast', 'prophecy_2027'],
          },
        },
      })
      const parsed = JSON.parse(aiRes.text || '{}') as Partial<AiNarrative>
      narrative = {
        epithet: parsed.epithet?.trim() || fallbackNarrative.epithet,
        roast: parsed.roast?.trim() || fallbackNarrative.roast,
        prophecy_2027:
          parsed.prophecy_2027?.trim() || fallbackNarrative.prophecy_2027,
      }
      modelsUsed = ['gemini-2.5-flash']
      responseSource = 'netlify-ai-gateway-live'
    } catch {
      narrative = fallbackNarrative
      modelsUsed = ['local-stats']
      responseSource = 'local-stats-fallback'
    } finally {
      clearTimeout(timeout)
    }

    const saga = `Across 2026, @${ghUser.login.toLowerCase()} forged ${metrics.commits_2026.toLocaleString()} commits in ${metrics.top_language} across ${ghUser.public_repos} public repositories. A ${heroStats.longest_streak}-day streak and a ${heroStats.best_month} surge turned the year into a legend.`

    const canonicalUsername = ghUser.login.toLowerCase()

    await db.sql`
      ALTER TABLE developers ADD COLUMN IF NOT EXISTS contribution_json TEXT
    `

    const upserted = await db.sql`
      INSERT INTO developers (
        username, avatar_url, name, public_repos, followers, commits_2026,
        top_language, hero_class, hero_title, level, xp, attack, defense, speed,
        signature_weapon, saga, roast, quest_2027, models_used, contribution_json, longest_streak, best_month, updated_at
      ) VALUES (
        ${canonicalUsername},
        ${ghUser.avatar_url},
        ${ghUser.name || ghUser.login},
        ${ghUser.public_repos},
        ${ghUser.followers},
        ${metrics.commits_2026},
        ${metrics.top_language},
        ${flavor.hero_class},
        ${narrative.epithet},
        ${metrics.level},
        ${metrics.xp},
        ${flavor.attack},
        ${flavor.defense},
        ${flavor.speed},
        ${flavor.signature_weapon},
        ${saga},
        ${narrative.roast},
        ${narrative.prophecy_2027},
        ${JSON.stringify(modelsUsed)}::jsonb,
        ${JSON.stringify(contributionWeeks)},
        ${heroStats.longest_streak},
        ${heroStats.best_month},
        NOW()
      )
      ON CONFLICT (username) DO UPDATE SET
        avatar_url = EXCLUDED.avatar_url,
        name = EXCLUDED.name,
        public_repos = EXCLUDED.public_repos,
        followers = EXCLUDED.followers,
        commits_2026 = EXCLUDED.commits_2026,
        top_language = EXCLUDED.top_language,
        hero_class = EXCLUDED.hero_class,
        hero_title = EXCLUDED.hero_title,
        level = EXCLUDED.level,
        xp = EXCLUDED.xp,
        attack = EXCLUDED.attack,
        defense = EXCLUDED.defense,
        speed = EXCLUDED.speed,
        signature_weapon = EXCLUDED.signature_weapon,
        saga = EXCLUDED.saga,
        roast = EXCLUDED.roast,
        quest_2027 = EXCLUDED.quest_2027,
        models_used = EXCLUDED.models_used,
        contribution_json = EXCLUDED.contribution_json,
        longest_streak = EXCLUDED.longest_streak,
        best_month = EXCLUDED.best_month,
        updated_at = NOW()
      RETURNING *
    `

    return Response.json({
      source: responseSource,
      hero: {
        ...(upserted[0] as Record<string, unknown>),
        ...heroStats,
        contribution_weeks: contributionWeeks,
      },
    })
  } catch (err) {
    console.error('[DB ERROR]', err)
    const message = err instanceof Error ? err.message : 'Failed to unwrap developer.'
    return Response.json({ error: message }, { status: 500 })
  }
}
