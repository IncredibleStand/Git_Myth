import Anthropic from '@anthropic-ai/sdk'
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

interface GeminiHeroStats {
  hero_class: string
  hero_title: string
  signature_weapon: string
  attack: number
  defense: number
  speed: number
}

interface ClaudeNarrative {
  saga: string
  roast: string
  quest_2027: string
}

function clampStat(val: number): number {
  const n = Math.round(Number(val) || 65)
  return Math.max(45, Math.min(99, n))
}

function isLocalDev(): boolean {
  return process.env.NETLIFY_DEV === 'true' || process.env.CONTEXT === 'dev'
}

function isGatewayFreeTierError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err)
  return (
    msg.includes('Direct AI Gateway access') ||
    msg.includes('free tier') ||
    msg.includes('403')
  )
}

function buildLocalFallbackHero(
  username: string,
  topLanguage: string,
  commits2026: number,
  publicRepos: number,
  level: number
): {
  stats: GeminiHeroStats
  narrative: ClaudeNarrative
  modelsUsed: Record<string, string>
} {
  const seed = username
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  return {
    stats: {
      hero_class: `${topLanguage} Vanguard`,
      hero_title: `Keeper of ${publicRepos} Repositories`,
      signature_weapon: `${topLanguage} Blade of Mainline`,
      attack: clampStat(55 + ((seed + commits2026) % 40)),
      defense: clampStat(55 + ((seed * 3 + publicRepos) % 40)),
      speed: clampStat(55 + ((seed * 7 + level) % 40)),
    },
    narrative: {
      saga: `Across 2026, @${username} forged ${commits2026} commits in ${topLanguage} across ${publicRepos} public repositories. Every pull request landed with surgical precision.`,
      roast: `Allegedly pushed to main on a Friday and called it "continuous delivery." Still, the build somehow stayed green.`,
      quest_2027: `In 2027, @${username} will conquer production latency and ship zero-bug releases.`,
    },
    modelsUsed: {
      stats_engine: 'local-dev-fallback (AI Gateway active in prod)',
      lore_engine: 'local-dev-fallback (AI Gateway active in prod)',
    },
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

  let topLanguage = 'Polyglot'
  let maxCount = 0
  for (const [lang, count] of Object.entries(langCounts)) {
    if (count > maxCount) {
      maxCount = count
      topLanguage = lang
    }
  }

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
        'User-Agent': 'CommitQuest-2026',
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
          'User-Agent': 'CommitQuest-2026',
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
      'User-Agent': 'CommitQuest-2026-Netlify-Unwrapped',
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
    const refresh = Boolean(body.refresh)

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
        SELECT * FROM developers WHERE LOWER(username) = ${rawUsername} LIMIT 1
      `
      if (existing.length > 0) {
        const row = existing[0] as Record<string, unknown>
        const extra = deriveHeroStats({
          username: String(row.username ?? rawUsername),
          commits2026: Number(row.commits_2026) || 0,
          publicRepos: Number(row.public_repos) || 0,
          followers: Number(row.followers) || 0,
        })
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
    const heroStats = deriveHeroStats({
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
        heroStats.longest_streak,
        heroStats.best_month
      )

    const ai = new GoogleGenAI({})
    const anthropic = new Anthropic()

    const promptContext = `Developer: @${ghUser.login} (${ghUser.name || ghUser.login})
Top Language: ${metrics.top_language}
Public Repos: ${ghUser.public_repos}
Followers: ${ghUser.followers}
2026 Commits: ${metrics.commits_2026}
Level: ${metrics.level}
XP: ${metrics.xp}`

    let stats: GeminiHeroStats
    let narrative: ClaudeNarrative
    let modelsUsed: Record<string, string> | string[] = [
      'gemini-3.8-flash',
      'claude-sonnet-5-5',
    ]
    let responseSource = 'netlify-ai-gateway-live'

    try {
      const [geminiRes, claudeRes] = await Promise.all([
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: `Generate an RPG character sheet for this 2026 developer:\n${promptContext}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                hero_class: {
                  type: Type.STRING,
                  description: 'Creative 2-3 word RPG class',
                },
                hero_title: {
                  type: Type.STRING,
                  description: 'Epic 3-5 word epithet',
                },
                signature_weapon: {
                  type: Type.STRING,
                  description: 'Tech-themed RPG weapon',
                },
                attack: {
                  type: Type.INTEGER,
                  description: 'Stat between 45 and 99',
                },
                defense: {
                  type: Type.INTEGER,
                  description: 'Stat between 45 and 99',
                },
                speed: {
                  type: Type.INTEGER,
                  description: 'Stat between 45 and 99',
                },
              },
              required: [
                'hero_class',
                'hero_title',
                'signature_weapon',
                'attack',
                'defense',
                'speed',
              ],
            },
          },
        }),
        anthropic.messages.create({
          model: 'claude-sonnet-5-5',
          max_tokens: 450,
          messages: [
            {
              role: 'user',
              content: `You are an RPG narrator for CommitQuest 2026 Unwrapped. Return ONLY valid JSON with keys "saga" (2 epic sentences about their 2026 coding year), "roast" (2 witty, playful sentences roasting their commit habits), and "quest_2027" (1 bold prophecy for 2027). Do not include markdown fences.\n\n${promptContext}`,
            },
          ],
        }),
      ])

      const geminiText = geminiRes.text || '{}'
      stats = JSON.parse(geminiText) as GeminiHeroStats

      const claudeBlock = claudeRes.content.find((b) => b.type === 'text')
      const claudeRaw =
        claudeBlock && 'text' in claudeBlock ? claudeBlock.text : '{}'
      const cleanedClaude = claudeRaw.replace(/```json|```/g, '').trim()
      narrative = JSON.parse(cleanedClaude) as ClaudeNarrative
    } catch (aiErr) {
      if (!isLocalDev() && !isGatewayFreeTierError(aiErr)) {
        throw aiErr
      }
      const fallback = buildLocalFallbackHero(
        ghUser.login.toLowerCase(),
        metrics.top_language,
        metrics.commits_2026,
        ghUser.public_repos,
        metrics.level
      )
      stats = fallback.stats
      narrative = fallback.narrative
      modelsUsed = fallback.modelsUsed
      responseSource = 'local-dev-fallback'
    }

    const canonicalUsername = ghUser.login.toLowerCase()

    await db.sql`
      ALTER TABLE developers ADD COLUMN IF NOT EXISTS contribution_json TEXT
    `

    const upserted = await db.sql`
      INSERT INTO developers (
        username, avatar_url, name, public_repos, followers, commits_2026,
        top_language, hero_class, hero_title, level, xp, attack, defense, speed,
        signature_weapon, saga, roast, quest_2027, models_used, contribution_json, updated_at
      ) VALUES (
        ${canonicalUsername},
        ${ghUser.avatar_url},
        ${ghUser.name || ghUser.login},
        ${ghUser.public_repos},
        ${ghUser.followers},
        ${metrics.commits_2026},
        ${metrics.top_language},
        ${stats.hero_class || 'Code Ronin'},
        ${stats.hero_title || 'Architect of the Nightly Build'},
        ${metrics.level},
        ${metrics.xp},
        ${clampStat(stats.attack)},
        ${clampStat(stats.defense)},
        ${clampStat(stats.speed)},
        ${stats.signature_weapon || 'Mechanical Keyboard of Truth'},
        ${narrative.saga || 'Shipped relentless code across 2026 without flinching.'},
        ${narrative.roast || 'Committed directly to main on a Friday afternoon.'},
        ${narrative.quest_2027 || 'Will conquer production latency once and for all.'},
        ${JSON.stringify(modelsUsed)}::jsonb,
        ${JSON.stringify(contributionWeeks)},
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
