import { getDatabase } from '@netlify/database'
import type { Config } from '@netlify/functions'

export const config: Config = {
  path: '/api/og',
}

interface HeroRow {
  username: string
  hero_class: string
  level: number
  xp: number
  commits_2026: number
  attack: number
  defense: number
  speed: number
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function fallbackHero(username: string): HeroRow {
  const clean = username.replace(/^@/, '').toLowerCase() || 'developer'
  const seed = clean.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  return {
    username: clean,
    hero_class: 'Code Vanguard',
    level: 18 + (seed % 25),
    xp: 4200 + (seed % 50) * 180,
    commits_2026: 320 + (seed % 900),
    attack: 68 + (seed % 28),
    defense: 64 + ((seed * 3) % 30),
    speed: 70 + ((seed * 7) % 25),
  }
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const userParam = (url.searchParams.get('user') || '').trim().toLowerCase()
  const challengerParam = (url.searchParams.get('challenger') || '')
    .trim()
    .toLowerCase()
  const opponentParam = (url.searchParams.get('opponent') || '')
    .trim()
    .toLowerCase()

  let hero = fallbackHero(userParam || challengerParam || 'commit-quest')

  try {
    const db = getDatabase()
    const target = userParam || challengerParam
    if (target) {
      const rows = (await db.sql`
        SELECT username, hero_class, level, xp, commits_2026, attack, defense, speed
        FROM developers
        WHERE LOWER(username) = ${target}
        LIMIT 1
      `) as HeroRow[]
      if (rows.length > 0) {
        hero = rows[0]
      }
    }
  } catch {
    // Use fallback hero if DB is unavailable
  }

  const titleText =
    challengerParam && opponentParam
      ? `@${escapeXml(challengerParam)} vs @${escapeXml(opponentParam)}`
      : `@${escapeXml(hero.username)}`

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#09090b" />
  <text x="195" y="405" text-anchor="end" font-family="sans-serif" font-weight="900" font-size="220" fill="none" stroke="#ccff33" stroke-opacity="0.24" stroke-width="3">20</text>
  <text x="1005" y="405" text-anchor="start" font-family="sans-serif" font-weight="900" font-size="220" fill="none" stroke="#ccff33" stroke-opacity="0.24" stroke-width="3">26</text>

  <rect x="220" y="45" width="760" height="540" rx="32" fill="#141418" stroke="#27272a" stroke-width="2" />

  <rect x="260" y="82" width="64" height="64" rx="18" fill="#ccff33" />
  <text x="292" y="124" text-anchor="middle" font-family="monospace" font-weight="900" font-size="24" fill="#09090b">${escapeXml(hero.username.slice(0, 2).toUpperCase())}</text>

  <text x="342" y="110" font-family="sans-serif" font-weight="900" font-size="28" fill="#fafafa">${titleText}</text>
  <text x="342" y="138" font-family="monospace" font-weight="700" font-size="16" fill="#a1a1aa">LVL ${hero.level} • ${hero.xp.toLocaleString()} XP</text>

  <rect x="260" y="174" width="330" height="146" rx="22" fill="#ccff33" />
  <text x="284" y="206" font-family="monospace" font-weight="700" font-size="14" fill="#09090b">2026 COMMITS</text>
  <text x="284" y="286" font-family="sans-serif" font-weight="900" font-size="68" fill="#09090b">${hero.commits_2026.toLocaleString()}</text>

  <rect x="610" y="174" width="330" height="146" rx="22" fill="#ff3898" />
  <text x="634" y="206" font-family="monospace" font-weight="700" font-size="14" fill="#09090b">RPG CLASS</text>
  <text x="634" y="266" font-family="sans-serif" font-weight="900" font-size="28" fill="#09090b">${escapeXml(hero.hero_class)}</text>

  <rect x="260" y="342" width="214" height="110" rx="20" fill="#cbb2fe" />
  <text x="282" y="374" font-family="monospace" font-weight="700" font-size="13" fill="#09090b">ATK</text>
  <text x="282" y="428" font-family="sans-serif" font-weight="900" font-size="42" fill="#09090b">${hero.attack}</text>

  <rect x="493" y="342" width="214" height="110" rx="20" fill="#ff6319" />
  <text x="515" y="374" font-family="monospace" font-weight="700" font-size="13" fill="#09090b">DEF</text>
  <text x="515" y="428" font-family="sans-serif" font-weight="900" font-size="42" fill="#09090b">${hero.defense}</text>

  <rect x="726" y="342" width="214" height="110" rx="20" fill="#2b35ff" />
  <text x="748" y="374" font-family="monospace" font-weight="700" font-size="13" fill="#ffffff">SPD</text>
  <text x="748" y="428" font-family="sans-serif" font-weight="900" font-size="42" fill="#ffffff">${hero.speed}</text>

  <text x="260" y="545" font-family="monospace" font-weight="700" font-size="15" fill="#a1a1aa">commit-quest.netlify.app</text>
  <text x="940" y="545" text-anchor="end" font-family="monospace" font-weight="700" font-size="15" fill="#fafafa">POWERED BY NETLIFY</text>
</svg>`

  return new Response(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
