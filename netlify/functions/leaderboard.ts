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

    await db.sql`
      CREATE TABLE IF NOT EXISTS developers (
        username TEXT PRIMARY KEY,
        avatar_url TEXT NOT NULL,
        name TEXT,
        public_repos INTEGER DEFAULT 0,
        followers INTEGER DEFAULT 0,
        commits_2026 INTEGER DEFAULT 0,
        top_language TEXT NOT NULL,
        hero_class TEXT NOT NULL,
        hero_title TEXT NOT NULL,
        level INTEGER NOT NULL,
        xp INTEGER NOT NULL,
        attack INTEGER NOT NULL,
        defense INTEGER NOT NULL,
        speed INTEGER NOT NULL,
        signature_weapon TEXT NOT NULL,
        saga TEXT NOT NULL,
        roast TEXT NOT NULL,
        quest_2027 TEXT NOT NULL,
        models_used JSONB NOT NULL,
        quest_accepted BOOLEAN DEFAULT FALSE,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `
    await db.sql`
      ALTER TABLE developers ADD COLUMN IF NOT EXISTS quest_accepted BOOLEAN DEFAULT FALSE
    `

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
