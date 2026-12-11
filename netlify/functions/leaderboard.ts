import { getDatabase } from '@netlify/database'
import type { Config } from '@netlify/functions'

export const config: Config = {
  path: '/api/leaderboard',
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 })
  }

  try {
    const db = getDatabase()

    const [developers, recentBattles, statsRows] = await Promise.all([
      db.sql`
        SELECT username, avatar_url, name, hero_class, hero_title, level, xp,
               attack, defense, speed, top_language, commits_2026,
               COALESCE(quest_accepted, FALSE) AS quest_accepted
        FROM developers
        ORDER BY xp DESC
        LIMIT 15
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
          (SELECT COUNT(*)::int FROM battles) AS total_battles
      `,
    ])

    return Response.json({
      developers,
      recent_battles: recentBattles,
      stats: statsRows[0] || { total_heroes: 0, total_battles: 0 },
    })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to load leaderboard.'
    return Response.json({ error: message }, { status: 500 })
  }
}
