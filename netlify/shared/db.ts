import { getDatabase } from '@netlify/database'

export type SqlTag = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<unknown[]>

export interface DatabaseLike {
  sql: SqlTag
}

const memoryDevelopers = new Map<string, Record<string, unknown>>()
const memoryBattles: Record<string, unknown>[] = []

const memorySql: SqlTag = async (strings, ...values) => {
  const query = strings.join('$').replace(/\s+/g, ' ').trim()
  const lower = query.toLowerCase()

  if (
    lower.startsWith('create table') ||
    lower.startsWith('alter table') ||
    lower.startsWith('create index')
  ) {
    return []
  }

  if (lower.startsWith('insert into developers')) {
    const columnsMatch = query.match(
      /insert into developers \(([\s\S]*?)\) values/i
    )
    const columns = columnsMatch
      ? columnsMatch[1].split(',').map((column) => column.trim())
      : []
    const row: Record<string, unknown> = {}
    columns.forEach((column, index) => {
      if (index < values.length) row[column] = values[index]
    })
    const username = String(row.username ?? '').toLowerCase()
    const existing = memoryDevelopers.get(username) ?? {}
    const merged: Record<string, unknown> = {
      ...existing,
      ...row,
      username,
      updated_at: row.updated_at ?? new Date().toISOString(),
    }
    memoryDevelopers.set(username, merged)
    return [{ ...merged }]
  }

  if (lower.startsWith('update developers')) {
    const username = String(values[0] ?? '').toLowerCase()
    const row = memoryDevelopers.get(username)
    if (row) {
      if (lower.includes('quest_accepted')) row.quest_accepted = true
      const xpMatch = lower.match(/xp\s*=\s*xp\s*\+\s*(\d+)/)
      if (xpMatch) row.xp = Number(row.xp ?? 0) + Number(xpMatch[1])
      memoryDevelopers.set(username, row)
    }
    return []
  }

  if (lower.includes('total_heroes')) {
    return [
      {
        total_heroes: memoryDevelopers.size,
        total_battles: memoryBattles.length,
      },
    ]
  }

  if (lower.includes('as count')) {
    return [{ count: memoryDevelopers.size }]
  }

  if (lower.includes('from battles')) {
    return memoryBattles.slice(0, 10).map((row) => ({ ...row }))
  }

  if (lower.includes('from developers')) {
    if (lower.includes('where')) {
      const username = String(values[0] ?? '').toLowerCase()
      const row = memoryDevelopers.get(username)
      return row ? [{ ...row }] : []
    }
    return Array.from(memoryDevelopers.values())
      .sort((a, b) => Number(b.xp ?? 0) - Number(a.xp ?? 0))
      .slice(0, 50)
      .map((row) => ({ ...row }))
  }

  return []
}

let cached: DatabaseLike | null = null

export function getDb(): DatabaseLike {
  if (cached) return cached
  const netlifyUrl = process.env.NETLIFY_DATABASE_URL
  const connectionString = netlifyUrl || process.env.DATABASE_URL
  if (netlifyUrl) {
    cached = getDatabase() as unknown as DatabaseLike
  } else if (connectionString) {
    cached = getDatabase({ connectionString }) as unknown as DatabaseLike
  } else {
    cached = { sql: memorySql }
  }
  return cached
}

export function isMemoryDatabase(): boolean {
  return !process.env.NETLIFY_DATABASE_URL && !process.env.DATABASE_URL
}

export async function ensureSchema(db: DatabaseLike = getDb()): Promise<void> {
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
      contribution_json TEXT,
      longest_streak INTEGER,
      best_month TEXT,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `
  await db.sql`ALTER TABLE developers ADD COLUMN IF NOT EXISTS quest_accepted BOOLEAN DEFAULT FALSE`
  await db.sql`ALTER TABLE developers ADD COLUMN IF NOT EXISTS contribution_json TEXT`
  await db.sql`ALTER TABLE developers ADD COLUMN IF NOT EXISTS longest_streak INTEGER`
  await db.sql`ALTER TABLE developers ADD COLUMN IF NOT EXISTS best_month TEXT`
  await db.sql`ALTER TABLE developers ADD COLUMN IF NOT EXISTS active_days INTEGER`
  await db.sql`ALTER TABLE developers ADD COLUMN IF NOT EXISTS stars INTEGER`
  await db.sql`ALTER TABLE developers ADD COLUMN IF NOT EXISTS daily_contributions JSONB`
  await db.sql`
    CREATE TABLE IF NOT EXISTS battles (
      id SERIAL PRIMARY KEY,
      challenger TEXT NOT NULL REFERENCES developers(username) ON DELETE CASCADE,
      opponent TEXT NOT NULL REFERENCES developers(username) ON DELETE CASCADE,
      winner TEXT NOT NULL,
      commentary TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `
}
