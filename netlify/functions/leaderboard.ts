import { ensureSchema, getDb } from '../shared/db'
import type { DatabaseLike } from '../shared/db'
import type { Config } from '@netlify/functions'
import { deriveHeroStats } from '../shared/hero-stats'

export const config: Config = {
  path: '/api/leaderboard',
}

interface StarterLegend {
  username: string
  name: string
  commits: number
  level: number
  xp: number
  heroClass: string
  language: string
  longestStreak: number
  bestMonth: string
  attack: number
  defense: number
  speed: number
  questAccepted: boolean
}

const STARTER_LEGENDS: StarterLegend[] = [
  {
    username: 'torvalds',
    name: 'Linus Torvalds',
    commits: 2384,
    level: 99,
    xp: 6190077,
    heroClass: 'Kernel Warden',
    language: 'C',
    longestStreak: 61,
    bestMonth: 'October',
    attack: 99,
    defense: 96,
    speed: 72,
    questAccepted: false,
  },
  {
    username: 'gaearon',
    name: 'Dan Abramov',
    commits: 1806,
    level: 99,
    xp: 1467992,
    heroClass: 'React Arcanist',
    language: 'JavaScript',
    longestStreak: 34,
    bestMonth: 'August',
    attack: 94,
    defense: 82,
    speed: 96,
    questAccepted: false,
  },
  {
    username: 'biilmann',
    name: 'Mathias Biilmann',
    commits: 1797,
    level: 88,
    xp: 128400,
    heroClass: 'Deploy Paladin',
    language: 'TypeScript',
    longestStreak: 27,
    bestMonth: 'September',
    attack: 92,
    defense: 84,
    speed: 88,
    questAccepted: true,
  },
  {
    username: 'incrediblestand',
    name: 'Incredible Stand',
    commits: 890,
    level: 45,
    xp: 7200,
    heroClass: 'Chronomancer',
    language: 'Python',
    longestStreak: 18,
    bestMonth: 'June',
    attack: 78,
    defense: 70,
    speed: 81,
    questAccepted: false,
  },
]

async function seedStarterLegends(db: DatabaseLike): Promise<void> {
  for (const legend of STARTER_LEGENDS) {
    await db.sql`
      INSERT INTO developers (
        username, avatar_url, name, public_repos, followers, commits_2026,
        top_language, hero_class, hero_title, level, xp, attack, defense, speed,
        signature_weapon, saga, roast, quest_2027, models_used, contribution_json,
        longest_streak, best_month, quest_accepted, updated_at
      ) VALUES (
        ${legend.username},
        ${`https://github.com/${legend.username}.png`},
        ${legend.name},
        ${18},
        ${1200},
        ${legend.commits},
        ${legend.language},
        ${legend.heroClass},
        ${'Seasoned builder of the 2026 frontier.'},
        ${legend.level},
        ${legend.xp},
        ${legend.attack},
        ${legend.defense},
        ${legend.speed},
        ${`${legend.language} Sigil Blade`},
        ${'A 2026 saga forged across public repositories.'},
        ${'Ships fast, reviews faster.'},
        ${'To leave the codebase better than it was found.'},
        ${'[]'}::jsonb,
        ${null},
        ${legend.longestStreak},
        ${legend.bestMonth},
        ${legend.questAccepted},
        NOW()
      )
      ON CONFLICT (username) DO NOTHING
    `
  }
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 })
  }

  try {
    const db = getDb()
    await ensureSchema(db)

    const countRows = (await db.sql`
      SELECT COUNT(*)::int AS count FROM developers
    `) as { count: number }[]
    if (Number(countRows[0]?.count ?? 0) === 0) {
      await seedStarterLegends(db)
    }

    const [developers, recentBattles, statsRows] = await Promise.all([
      db.sql`
        SELECT username, avatar_url, name, hero_class, hero_title, level, xp,
               attack, defense, speed, top_language, commits_2026,
               public_repos, followers, contribution_json, updated_at,
               COALESCE(quest_accepted, FALSE) AS quest_accepted
        FROM developers
        ORDER BY updated_at DESC NULLS LAST, xp DESC
        LIMIT 100
      `,
      db.sql`
        SELECT
          b.id,
          b.challenger,
          b.opponent,
          b.winner,
          b.commentary,
          b.created_at,
          c.avatar_url AS challenger_avatar,
          o.avatar_url AS opponent_avatar
        FROM battles b
        LEFT JOIN developers c ON c.username = b.challenger
        LEFT JOIN developers o ON o.username = b.opponent
        ORDER BY b.created_at DESC
        LIMIT 10
      `,
      db.sql`
        SELECT
          (SELECT COUNT(*)::int FROM developers) AS total_heroes,
          (SELECT COUNT(*)::int FROM battles) AS total_battles,
          (SELECT COUNT(*)::int FROM developers) AS total_count
      `,
    ])

    const enrichedDevelopers = (
      developers as Array<Record<string, unknown>>
    ).map((dev) => {
      const { contribution_json, ...rest } = dev
      const extra = deriveHeroStats({
        username: String(dev.username ?? ''),
        commits2026: Number(dev.commits_2026) || 0,
        publicRepos: Number(dev.public_repos) || 0,
        followers: Number(dev.followers) || 0,
      })
      let contribution_weeks: unknown = undefined
      if (typeof contribution_json === 'string' && contribution_json) {
        try {
          contribution_weeks = JSON.parse(contribution_json)
        } catch {
          contribution_weeks = undefined
        }
      }
      return { ...rest, ...extra, contribution_weeks }
    })

    return Response.json(
      {
        developers: enrichedDevelopers,
        legends: enrichedDevelopers,
        totalCount: Number(
          (statsRows[0] as { total_count?: number } | undefined)?.total_count ??
            enrichedDevelopers.length
        ),
        recent_battles: recentBattles,
        battles: recentBattles,
        stats: statsRows[0] || { total_heroes: 0, total_battles: 0 },
      },
      {
        headers: {
          'Cache-Control':
            'public, max-age=5, s-maxage=10, stale-while-revalidate=30',
        },
      }
    )
  } catch (err) {
    console.error('[DB ERROR]', err)
    const message =
      err instanceof Error ? err.message : 'Failed to load leaderboard.'
    return Response.json({ error: message }, { status: 500 })
  }
}
