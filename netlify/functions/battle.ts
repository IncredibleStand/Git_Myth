import { GoogleGenAI } from '@google/genai'
import { getDatabase } from '@netlify/database'
import type { Config } from '@netlify/functions'

export const config: Config = {
  path: '/api/battle',
}

interface BattleRequest {
  challenger?: string
  opponent?: string
}

interface DeveloperRow {
  username: string
  avatar_url: string
  name: string | null
  hero_class: string
  hero_title: string
  level: number
  xp: number
  attack: number
  defense: number
  speed: number
  signature_weapon: string
}

async function ensureHero(
  username: string,
  reqUrl: string
): Promise<DeveloperRow> {
  const db = getDatabase()
  const clean = username.trim().replace(/^@/, '').toLowerCase()
  const rows = (await db.sql`
    SELECT * FROM developers WHERE LOWER(username) = ${clean} LIMIT 1
  `) as DeveloperRow[]

  if (rows.length > 0) {
    return rows[0]
  }

  const unwrapUrl = new URL('/api/unwrap', reqUrl)
  const res = await fetch(unwrapUrl.toString(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: clean }),
  })

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(errBody.error || `Could not unwrap @${clean}`)
  }

  const data = (await res.json()) as { hero: DeveloperRow }
  return data.hero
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

function simulateBattle(a: DeveloperRow, b: DeveloperRow) {
  let hpA = 100 + a.defense * 0.6 + a.level * 0.5
  let hpB = 100 + b.defense * 0.6 + b.level * 0.5

  const aFirst = a.speed >= b.speed
  let rounds = 0

  while (hpA > 0 && hpB > 0 && rounds < 12) {
    rounds++
    const dmgA = Math.max(8, a.attack * 0.35 - b.defense * 0.14 + (rounds % 3) * 3)
    const dmgB = Math.max(8, b.attack * 0.35 - a.defense * 0.14 + ((rounds + 1) % 3) * 3)

    if (aFirst) {
      hpB -= dmgA
      if (hpB <= 0) break
      hpA -= dmgB
    } else {
      hpA -= dmgB
      if (hpA <= 0) break
      hpB -= dmgA
    }
  }

  const winner = hpA >= hpB ? a.username : b.username
  return {
    winner,
    rounds,
    challenger_hp_left: Math.max(0, Math.round(hpA)),
    opponent_hp_left: Math.max(0, Math.round(hpB)),
  }
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 })
  }

  try {
    const body = (await req.json()) as BattleRequest
    const cName = (body.challenger || '').trim().replace(/^@/, '').toLowerCase()
    const oName = (body.opponent || '').trim().replace(/^@/, '').toLowerCase()

    if (!cName || !oName) {
      return Response.json(
        { error: 'Both challenger and opponent usernames are required.' },
        { status: 400 }
      )
    }

    if (cName === oName) {
      return Response.json(
        { error: 'A hero cannot battle themselves. Pick two different usernames.' },
        { status: 400 }
      )
    }

    const [challenger, opponent] = await Promise.all([
      ensureHero(cName, req.url),
      ensureHero(oName, req.url),
    ])

    const outcome = simulateBattle(challenger, opponent)
    const ai = new GoogleGenAI({})

    const battlePrompt = `Write a punchy 3-sentence RPG battle play-by-play commentary.
Challenger: @${challenger.username} (${challenger.hero_class}, Lvl ${challenger.level}, ATK ${challenger.attack}, DEF ${challenger.defense}, SPD ${challenger.speed}, Weapon: ${challenger.signature_weapon})
Opponent: @${opponent.username} (${opponent.hero_class}, Lvl ${opponent.level}, ATK ${opponent.attack}, DEF ${opponent.defense}, SPD ${opponent.speed}, Weapon: ${opponent.signature_weapon})
Winner: @${outcome.winner} in ${outcome.rounds} rounds.
Keep it energetic, developer-themed, and exactly 3 sentences.`

    let commentary: string
    try {
      const geminiRes = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: battlePrompt,
      })

      commentary =
        geminiRes.text?.trim() ||
        `@${challenger.username} and @${opponent.username} clashed in a fierce ${outcome.rounds}-round duel. Ultimately, @${outcome.winner} landed the decisive merge-conflict strike to claim victory.`
    } catch (aiErr) {
      if (!isLocalDev() && !isGatewayFreeTierError(aiErr)) {
        throw aiErr
      }
      const loser =
        outcome.winner === challenger.username
          ? opponent.username
          : challenger.username
      commentary = `@${challenger.username} opened the ${outcome.rounds}-round clash with a relentless barrage, while @${opponent.username} countered with ironclad CI/CD defenses. After trading heavy commits, @${outcome.winner} bypassed @${loser}'s guard with a critical production hotfix. Victory goes to @${outcome.winner} in a thrilling ${outcome.rounds}-round showdown!`
    }

    const db = getDatabase()
    const inserted = await db.sql`
      INSERT INTO battles (challenger, opponent, winner, commentary)
      VALUES (${challenger.username}, ${opponent.username}, ${outcome.winner}, ${commentary})
      RETURNING *
    `

    await db.sql`
      UPDATE developers
      SET xp = xp + 150
      WHERE LOWER(username) = ${outcome.winner.toLowerCase()}
    `

    return Response.json({
      battle: inserted[0],
      challenger,
      opponent,
      outcome,
      commentary,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Battle failed.'
    return Response.json({ error: message }, { status: 500 })
  }
}
