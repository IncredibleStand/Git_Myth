import Anthropic from '@anthropic-ai/sdk'
import { GoogleGenAI, Type } from '@google/genai'
import { getDatabase } from '@netlify/database'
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

    const db = getDatabase()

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
        return Response.json({
          source: 'netlify-database-cache',
          hero: { ...row, ...extra },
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

    const upserted = await db.sql`
      INSERT INTO developers (
        username, avatar_url, name, public_repos, followers, commits_2026,
        top_language, hero_class, hero_title, level, xp, attack, defense, speed,
        signature_weapon, saga, roast, quest_2027, models_used, updated_at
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
        updated_at = NOW()
      RETURNING *
    `

    return Response.json({
      source: responseSource,
      hero: { ...(upserted[0] as Record<string, unknown>), ...heroStats },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to unwrap developer.'
    return Response.json({ error: message }, { status: 500 })
  }
}
