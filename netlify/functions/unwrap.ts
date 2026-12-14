import { GoogleGenAI, Type } from '@google/genai'
import { ensureSchema, getDb } from '../shared/db'
import type { Config } from '@netlify/functions'
import { computeRpgStats, levelForXp } from '../../shared/rpg'

export const config: Config = {
  path: '/api/unwrap',
}

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE_HEADERS })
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
  fork?: boolean
  size?: number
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

function normalizeLanguage(value: unknown): string {
  const text = typeof value === 'string' ? value.trim() : ''
  return text && text.toLowerCase() !== 'unknown' ? text : 'Polyglot'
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
    Polyglot: 'Mythic Wanderer',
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
  const language = normalizeLanguage(topLanguage)
  const seed = (language.length * 17 + commits + level) % 1000
  const weaponTypes = ['Blade', 'Staff', 'Hammer', 'Daggers', 'Cannon']
  return {
    hero_class: heroClassFor(language),
    signature_weapon: `${language} ${weaponTypes[seed % weaponTypes.length]} of Mainline`,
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

function computeRosterMetrics(
  repos: GitHubRepo[],
  commits2026: number,
  longestStreak: number,
  bestMonth: string,
  activeDays: number
) {
  const owned = repos.filter((repo) => !repo.fork)
  const active2026 = owned.filter(
    (repo) =>
      repo.pushed_at && new Date(repo.pushed_at).getUTCFullYear() === 2026
  )
  const pool = active2026.length > 0 ? active2026 : owned

  const langWeights = new Map<string, number>()
  for (const repo of pool) {
    if (!repo.language) continue
    langWeights.set(
      repo.language,
      (langWeights.get(repo.language) ?? 0) + Math.max(1, repo.size ?? 0)
    )
  }
  const rankedLanguages = [...langWeights.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
  )
  const rawLanguage = rankedLanguages[0]?.[0]?.trim()
  const topLanguage =
    rawLanguage && rawLanguage.toLowerCase() !== 'unknown'
      ? rawLanguage
      : 'Polyglot'
  const totalStars = owned.reduce(
    (sum, repo) => sum + (repo.stargazers_count || 0),
    0
  )

  const rpg = computeRpgStats({
    commits2026,
    activeDays,
    longestStreak,
    stars: totalStars,
  })

  return {
    commits_2026: commits2026,
    top_language: topLanguage,
    xp: rpg.xp,
    level: rpg.level,
    attack: rpg.attack,
    defense: rpg.defense,
    speed: rpg.speed,
    total_stars: totalStars,
    longest_streak: longestStreak,
    best_month: bestMonth,
    active_days: activeDays,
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

function contributionDate(week: number, day: number): Date {
  const date = new Date(CONTRIBUTION_START)
  date.setUTCDate(date.getUTCDate() + week * 7 + day)
  return date
}

function hashString(text: string): number {
  let hash = 0
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 100000
  }
  return hash
}

async function githubProfileExists(username: string): Promise<boolean> {
  try {
    const res = await fetch(
      `https://github.com/${encodeURIComponent(username)}`,
      {
        method: 'HEAD',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; GitMyth/2026; +https://gitmyth.netlify.app)',
        },
      }
    )
    return res.status !== 404
  } catch {
    return true
  }
}

function seededContributionDays(username: string, commits: number) {
  const seed = hashString(username)
  const dayMap = new Map<string, { count: number; level: number }>()
  for (let week = 0; week < 53; week += 1) {
    for (let day = 0; day < 7; day += 1) {
      const key = contributionDate(week, day).toISOString().slice(0, 10)
      if (!key.startsWith('2026')) {
        dayMap.set(key, { count: 0, level: 0 })
        continue
      }
      const weekend = day === 0 || day === 6
      const noise = 0.3 + (((week * 13 + day * 7 + seed) % 11) / 10)
      const count = Math.max(
        0,
        Math.round((commits / 200) * (weekend ? 0.35 : 1) * noise)
      )
      const level =
        count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 11 ? 3 : 4
      dayMap.set(key, { count, level })
    }
  }
  const weeks = buildContributionWeeks(dayMap)
  const days = weeks.flat().filter((day) => day.date.startsWith('2026'))
  return { weeks, days, total: commits }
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

function metricsFromDays(days: ContributionDay[]) {
  const sorted = days
    .filter((day) => day.date.startsWith('2026'))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
  const activeDays = sorted.filter((day) => day.count > 0).length
  let longestStreak = 0
  let currentStreak = 0
  for (const day of sorted) {
    if (day.count > 0) {
      currentStreak += 1
      longestStreak = Math.max(longestStreak, currentStreak)
    } else {
      currentStreak = 0
    }
  }
  const monthly = Array.from({ length: 12 }, () => 0)
  for (const day of sorted) {
    monthly[new Date(`${day.date}T00:00:00Z`).getUTCMonth()] += day.count
  }
  let best = 0
  for (let month = 1; month < 12; month += 1) {
    if (monthly[month] > monthly[best]) best = month
  }
  return {
    activeDays,
    longestStreak,
    bestMonth: CONTRIBUTION_MONTHS[best],
  }
}

function parseContributionHtml(html: string): {
  weeks: ContributionWeek[]
  days: ContributionDay[]
  total: number
} | null {
  const counts = new Map<string, number>()
  const tooltipRegex =
    /<tool-tip[^>]*for="([^"]+)"[^>]*>([\d,]+) contributions? on [^<]*<\/tool-tip>/g
  let tooltip: RegExpExecArray | null
  while ((tooltip = tooltipRegex.exec(html))) {
    counts.set(tooltip[1], Number(tooltip[2].replace(/,/g, '')))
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

  const days: ContributionDay[] = [...dayMap.entries()]
    .map(([date, value]) => ({ date, count: value.count, level: value.level }))
    .sort((a, b) => a.date.localeCompare(b.date))
  if (days.length === 0) return null

  const heading = html.match(/([\d,]+)\s+contributions?\s+in\s+2026/i)
  const total = heading
    ? Number(heading[1].replace(/,/g, ''))
    : days.reduce((sum, day) => sum + day.count, 0)

  return { weeks: buildContributionWeeks(dayMap), days, total }
}

async function fetchContributionRange(
  username: string,
  from: string,
  to: string
): Promise<{
  data: { weeks: ContributionWeek[]; days: ContributionDay[]; total: number } | null
  status: number
}> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    const res = await fetch(
      `https://github.com/users/${encodeURIComponent(username)}/contributions?from=${from}&to=${to}`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; GitMyth/2026; +https://gitmyth.netlify.app)',
          Accept: 'text/html',
        },
        signal: controller.signal,
      }
    )
    clearTimeout(timer)
    if (!res.ok) return { data: null, status: res.status }
    return { data: parseContributionHtml(await res.text()), status: res.status }
  } catch {
    return { data: null, status: 0 }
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
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'GitMyth-2026',
  }
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  }
  const res = await fetch(url, { headers })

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
    return json({ error: 'Method not allowed' }, 405)
  }

  try {
    const body = (await req.json()) as UnwrapRequest
    const targetUser = (body.username || '')
      .trim()
      .replace(/^@+/, '')
      .toLowerCase()
    const refresh = Boolean(
      body.refresh ||
        body.forceRefresh ||
        new URL(req.url).searchParams.get('refresh') === 'true'
    )

    if (!targetUser) {
      return json({ error: 'GitHub username is required.' }, 400)
    }

    const GITHUB_USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i
    if (!GITHUB_USERNAME.test(targetUser)) {
      return json({ error: 'Enter a valid GitHub username.' }, 400)
    }

    const db = getDb()
    await ensureSchema(db)

    if (!refresh) {
      const existing = await db.sql`
        SELECT * FROM developers WHERE LOWER(username) = ${targetUser} LIMIT 1
      `
      const cachedRow = existing[0] as Record<string, unknown> | undefined
      if (
        cachedRow &&
        String(cachedRow.username ?? '').toLowerCase() === targetUser
      ) {
        const row = cachedRow
        const storedWeeks = parseStoredWeeks(row.contribution_json)
        let parsedDaily: ContributionDay[] | null = null
        if (Array.isArray(row.daily_contributions)) {
          parsedDaily = row.daily_contributions as ContributionDay[]
        } else if (typeof row.daily_contributions === 'string') {
          try {
            const parsed = JSON.parse(row.daily_contributions) as ContributionDay[]
            if (Array.isArray(parsed)) parsedDaily = parsed
          } catch {
            parsedDaily = null
          }
        }
        const storedDays =
          parsedDaily && parsedDaily.length > 0
            ? parsedDaily
            : storedWeeks
              ? storedWeeks.flat().filter((day) => day.date.startsWith('2026'))
              : []
        const storedTotal = storedDays
          .filter((day) => day.date.startsWith('2026'))
          .reduce((sum, day) => sum + (Number(day.count) || 0), 0)
        const hasDailyHeatmap =
          Array.isArray(parsedDaily) && parsedDaily.length >= 365
        const isFresh =
          storedWeeks !== null &&
          storedDays.length > 0 &&
          hasDailyHeatmap &&
          storedTotal === Number(row.commits_2026)

        if (isFresh) {
          const storedMetrics = metricsFromDays(storedDays)
          const cachedXp = Number(row.xp) || 0
          return json({
            source: 'netlify-database-cache',
            hero: {
              ...row,
              level: levelForXp(cachedXp),
              xp: cachedXp,
              contribution_weeks: storedWeeks,
              daily_contributions: storedDays,
              active_days: Number(row.active_days) || storedMetrics.activeDays,
              longest_streak:
                Number(row.longest_streak) || storedMetrics.longestStreak,
              best_month:
                typeof row.best_month === 'string' && row.best_month
                  ? row.best_month
                  : storedMetrics.bestMonth,
              top_language: normalizeLanguage(row.top_language),
            },
          })
        }
      }
    }

    // Fetch live profile, exact 2026 calendar, 2025 baseline, owned repos, and events.
    const [userRes, calendarRes, calendar2025Res, reposRes, eventsRes] =
      await Promise.all([
        fetchGitHubJson<GitHubUser>(
          `https://api.github.com/users/${encodeURIComponent(targetUser)}`
        ),
        fetchContributionRange(targetUser, '2026-01-01', '2026-12-31'),
        fetchContributionRange(targetUser, '2025-01-01', '2025-12-31'),
        fetchGitHubJson<GitHubRepo[]>(
          `https://api.github.com/users/${encodeURIComponent(targetUser)}/repos?per_page=100&sort=pushed&type=owner`
        ),
        fetchGitHubJson<GitHubEvent[]>(
          `https://api.github.com/users/${encodeURIComponent(targetUser)}/events/public?per_page=100`
        ),
      ])

    if (userRes.status === 404 || calendarRes.status === 404) {
      return json({ error: `GitHub user "${targetUser}" was not found.` }, 404)
    }

    let ghUser: GitHubUser | null = userRes.data ?? null
    if (!ghUser && userRes.status === 429) {
      const exists = await githubProfileExists(targetUser)
      if (!exists) {
        return json(
          { error: `GitHub user "${targetUser}" was not found.` },
          404
        )
      }
      ghUser = {
        login: targetUser,
        name: null,
        avatar_url: `https://github.com/${encodeURIComponent(targetUser)}.png`,
        public_repos: 0,
        followers: 0,
      }
    }

    if (!ghUser) {
      return json(
        {
          error: userRes.error || `Could not load "${targetUser}" from GitHub.`,
        },
        userRes.status || 502
      )
    }

    const repos = reposRes.data || []
    const events = eventsRes.data || []
    const calendar2025 = calendar2025Res.data

    let calendar = calendarRes.data
    if (!calendar) {
      const pushCommits = events
        .filter(
          (event) =>
            event.type === 'PushEvent' &&
            event.created_at?.startsWith('2026')
        )
        .reduce(
          (sum, event) =>
            sum +
            (event.payload?.size ?? event.payload?.commits?.length ?? 1),
          0
        )
      const repos2026 = repos.filter((repo) =>
        repo.pushed_at?.startsWith('2026')
      ).length
      const fallbackCommits = Math.max(
        24,
        pushCommits + repos2026 * 12,
        (ghUser.public_repos || 0) * 4 + 24
      )
      calendar = seededContributionDays(targetUser, fallbackCommits)
    }

    const contributionWeeks = calendar.weeks
    const calendarMetrics = metricsFromDays(calendar.days)
    const metrics = computeRosterMetrics(
      repos,
      calendar.total,
      calendarMetrics.longestStreak,
      calendarMetrics.bestMonth,
      calendarMetrics.activeDays
    )

    const stats2025 = calendar2025
      ? (() => {
          const past = metricsFromDays(calendar2025.days)
          const bestDayCounts = new Map<string, number>()
          for (const day of calendar2025.days) {
            const label = new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
              'en-US',
              { weekday: 'long', timeZone: 'UTC' }
            )
            bestDayCounts.set(label, (bestDayCounts.get(label) ?? 0) + day.count)
          }
          const bestDay =
            [...bestDayCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ??
            'Thursday'
          return {
            commits: calendar2025.total,
            longest_streak: past.longestStreak,
            active_days: past.activeDays,
            best_month: past.bestMonth,
            best_day: bestDay,
            stars: 0,
          }
        })()
      : undefined

    const weekdayTotals = new Map<string, number>()
    for (const day of calendar.days) {
      const label = new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
        'en-US',
        { weekday: 'long', timeZone: 'UTC' }
      )
      weekdayTotals.set(label, (weekdayTotals.get(label) ?? 0) + day.count)
    }
    const bestDay2026 =
      [...weekdayTotals.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ??
      'Thursday'

    const heroStats = {
      ...metrics,
      best_day: bestDay2026,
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

    const monthArticle = /^[aeiou]/i.test(heroStats.best_month) ? 'an' : 'a'
    const saga = `Across 2026, @${ghUser.login.toLowerCase()} forged ${metrics.commits_2026.toLocaleString()} commits in ${metrics.top_language} across ${ghUser.public_repos} public repositories. A ${heroStats.longest_streak}-day streak and ${monthArticle} ${heroStats.best_month} surge turned the year into a legend.`

    const canonicalUsername = ghUser.login.toLowerCase()

    await db.sql`
      ALTER TABLE developers ADD COLUMN IF NOT EXISTS contribution_json TEXT
    `

    const upserted = await db.sql`
      INSERT INTO developers (
        username, avatar_url, name, public_repos, followers, commits_2026,
        top_language, hero_class, hero_title, level, xp, attack, defense, speed,
        signature_weapon, saga, roast, quest_2027, models_used, contribution_json, longest_streak, best_month, active_days, stars, daily_contributions, updated_at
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
        ${metrics.attack},
        ${metrics.defense},
        ${metrics.speed},
        ${flavor.signature_weapon},
        ${saga},
        ${narrative.roast},
        ${narrative.prophecy_2027},
        ${JSON.stringify(modelsUsed)}::jsonb,
        ${JSON.stringify(contributionWeeks)},
        ${heroStats.longest_streak},
        ${heroStats.best_month},
        ${heroStats.active_days},
        ${heroStats.total_stars},
        ${JSON.stringify(calendar.days)}::jsonb,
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
        active_days = EXCLUDED.active_days,
        stars = EXCLUDED.stars,
        daily_contributions = EXCLUDED.daily_contributions,
        updated_at = NOW()
      RETURNING *
    `

    return json({
      source: responseSource,
      hero: {
        ...(upserted[0] as Record<string, unknown>),
        ...heroStats,
        contribution_weeks: contributionWeeks,
        daily_contributions: calendar.days,
        ...(stats2025 ? { stats_2025: stats2025 } : {}),
      },
    })
  } catch (err) {
    console.error('[DB ERROR]', err)
    const message = err instanceof Error ? err.message : 'Failed to unwrap developer.'
    return json({ error: message }, 500)
  }
}
