import { ensureSchema, getDb } from '../shared/db'
import type { DatabaseLike } from '../shared/db'
import type { Config } from '@netlify/functions'
import { deriveHeroStats } from '../shared/hero-stats'
import { computeRpgStats } from '../../shared/rpg'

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
  {
    username: 'wadewegner',
    name: 'Wade Wegner',
    commits: 1300,
    level: 49,
    xp: 89265,
    heroClass: 'Cloud Ranger',
    language: 'Go',
    longestStreak: 22,
    bestMonth: 'September',
    attack: 90,
    defense: 80,
    speed: 86,
    questAccepted: false,
  },
  {
    username: 'mluukkai',
    name: 'Matti Luukkainen',
    commits: 2487,
    level: 30,
    xp: 34095,
    heroClass: 'React Arcanist',
    language: 'JavaScript',
    longestStreak: 59,
    bestMonth: 'October',
    attack: 84,
    defense: 88,
    speed: 72,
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
        SELECT * FROM developers
        ORDER BY COALESCE(xp, 0)::bigint DESC
        LIMIT 50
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

    const enrichedDevelopers = await Promise.all(
      (developers as Array<Record<string, unknown>>).map(async (dev) => {
        const { contribution_json, daily_contributions, ...rest } = dev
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

        let days: { date: string; count: number }[] = []
        if (Array.isArray(daily_contributions)) {
          days = daily_contributions as { date: string; count: number }[]
        } else if (typeof daily_contributions === 'string') {
          try {
            days = JSON.parse(daily_contributions)
          } catch {
            days = []
          }
        }
        if (days.length === 0 && Array.isArray(contribution_weeks)) {
          days = (contribution_weeks as { date: string; count: number }[][])
            .flat()
            .filter((day) => day.date?.startsWith('2026'))
        }

        let computedActive = 0
        let computedStreak = 0
        let current = 0
        for (const day of days
          .filter((entry) => entry.date?.startsWith('2026'))
          .sort((a, b) => a.date.localeCompare(b.date))) {
          if (day.count > 0) {
            computedActive += 1
            current += 1
            computedStreak = Math.max(computedStreak, current)
          } else {
            current = 0
          }
        }

        const activeDays = Number(dev.active_days) || computedActive
        const longestStreak =
          Number(dev.longest_streak) || computedStreak
        const stars = Number(dev.stars) || 0
        const rpg = computeRpgStats({
          commits2026: Number(dev.commits_2026) || 0,
          activeDays,
          longestStreak,
          stars,
        })

        const storedXp = Number(dev.xp) || 0
        if (
          storedXp !== rpg.xp ||
          Number(dev.level) !== rpg.level ||
          Number(dev.attack) !== rpg.attack ||
          Number(dev.defense) !== rpg.defense ||
          Number(dev.speed) !== rpg.speed
        ) {
          await db.sql`
            UPDATE developers
            SET xp = ${rpg.xp}, level = ${rpg.level}, attack = ${rpg.attack},
                defense = ${rpg.defense}, speed = ${rpg.speed}
            WHERE LOWER(username) = ${String(dev.username ?? '').toLowerCase()}
          `
        }

        const consistentStats = {
          ...extra,
          ...rpg,
          active_days: activeDays,
          longest_streak: longestStreak,
          stars,
          top_language:
            typeof dev.top_language === 'string' &&
            dev.top_language.trim() &&
            dev.top_language.toLowerCase() !== 'unknown'
              ? dev.top_language
              : 'Polyglot',
          best_month:
            typeof dev.best_month === 'string' && dev.best_month
              ? dev.best_month
              : extra.best_month,
        }
        return {
          ...rest,
          ...consistentStats,
          contribution_weeks,
          daily_contributions: days,
        }
      })
    )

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
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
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
