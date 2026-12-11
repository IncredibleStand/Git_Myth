import { getDatabase } from '@netlify/database'
import type { Config } from '@netlify/functions'

export const config: Config = {
  path: '/api/quest',
}

interface QuestRequest {
  username?: string
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 })
  }

  try {
    const body = (await req.json()) as QuestRequest
    const username = (body.username || '').trim().replace(/^@/, '').toLowerCase()

    if (!username) {
      return Response.json({ error: 'Username is required.' }, { status: 400 })
    }

    const db = getDatabase()
    await db.sql`
      ALTER TABLE developers ADD COLUMN IF NOT EXISTS quest_accepted BOOLEAN DEFAULT FALSE
    `
    await db.sql`
      UPDATE developers SET quest_accepted = TRUE WHERE LOWER(username) = ${username}
    `

    return Response.json({ ok: true, quest_accepted: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to accept quest.'
    return Response.json({ error: message }, { status: 500 })
  }
}
