import { getDatabase } from '@netlify/database'
import type { Config } from '@netlify/functions'
import { Resvg } from '@resvg/resvg-js'

export const config: Config = {
  path: '/api/og',
}

interface HeroRow {
  username: string
  hero_class: string
  signature_weapon?: string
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
    signature_weapon: 'Mainline Blade',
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
        SELECT username, hero_class, signature_weapon, level, xp, commits_2026, attack, defense, speed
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

  const handleText =
    challengerParam && opponentParam
      ? `@${escapeXml(challengerParam)} vs @${escapeXml(opponentParam)}`
      : `@${escapeXml(hero.username)}`

  const weaponText = escapeXml(hero.signature_weapon || 'Mainline Blade')
  const classText = escapeXml(hero.hero_class)

  const contribBlocks = Array.from({ length: 12 }, (_, i) => {
    const colors = ['#15803d', '#22c55e', '#86efac', '#00FF00']
    const c = colors[(i * 3 + hero.level) % colors.length]
    return `<rect x="${48 + i * 28}" y="445" width="22" height="22" rx="6" fill="${c}" />`
  }).join('')

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#09090b" />
  <rect x="20" y="20" width="1160" height="590" rx="28" fill="#09090b" stroke="#27272a" stroke-width="2" />

  <!-- Left Column -->
  <rect x="48" y="52" width="76" height="76" rx="20" fill="#00FF00" />
  <text x="86" y="101" text-anchor="middle" font-family="monospace" font-weight="900" font-size="30" fill="#09090b">${escapeXml(hero.username.slice(0, 2).toUpperCase())}</text>

  <rect x="142" y="72" width="110" height="34" rx="17" fill="#fafafa" />
  <text x="197" y="94" text-anchor="middle" font-family="monospace" font-weight="900" font-size="14" fill="#09090b">LVL ${hero.level}</text>

  <text x="48" y="220" font-family="sans-serif" font-weight="900" font-size="76" fill="#fafafa">My</text>
  <text x="48" y="294" font-family="sans-serif" font-weight="900" font-size="76" fill="#00FF00">2026</text>

  <text x="48" y="346" font-family="monospace" font-weight="700" font-size="22" fill="#a1a1aa">${handleText}</text>

  ${contribBlocks}

  <text x="48" y="546" font-family="monospace" font-weight="700" font-size="15" fill="#71717a">commit-quest.netlify.app</text>
  <text x="1152" y="572" text-anchor="end" font-family="monospace" font-weight="700" font-size="15" fill="#fafafa">POWERED BY NETLIFY</text>

  <!-- Right Column Bento Grid -->
  <rect x="460" y="52" width="336" height="190" rx="26" fill="#00FF00" />
  <text x="488" y="90" font-family="monospace" font-weight="700" font-size="15" fill="#09090b">COMMITS</text>
  <text x="488" y="182" font-family="sans-serif" font-weight="900" font-size="78" fill="#09090b">${hero.commits_2026.toLocaleString()}</text>
  <rect x="488" y="206" width="18" height="14" rx="4" fill="#09090b" opacity="0.25" />
  <rect x="514" y="198" width="18" height="22" rx="4" fill="#09090b" opacity="0.45" />
  <rect x="540" y="192" width="18" height="28" rx="4" fill="#09090b" opacity="0.7" />
  <rect x="566" y="186" width="18" height="34" rx="4" fill="#09090b" />

  <rect x="816" y="52" width="336" height="190" rx="26" fill="#ff3898" />
  <text x="844" y="90" font-family="monospace" font-weight="700" font-size="15" fill="#09090b">XP POWER</text>
  <text x="844" y="176" font-family="sans-serif" font-weight="900" font-size="52" fill="#09090b">${hero.xp.toLocaleString()}</text>
  <text x="844" y="212" font-family="monospace" font-weight="700" font-size="16" fill="#09090b">XP EARNED</text>

  <!-- Middle Stat Tiles -->
  <rect x="460" y="262" width="217" height="150" rx="24" fill="#cbb2fe" />
  <text x="486" y="300" font-family="monospace" font-weight="700" font-size="14" fill="#09090b">ATTACK</text>
  <text x="486" y="376" font-family="sans-serif" font-weight="900" font-size="60" fill="#09090b">${hero.attack}</text>

  <rect x="697" y="262" width="217" height="150" rx="24" fill="#ff6319" />
  <text x="723" y="300" font-family="monospace" font-weight="700" font-size="14" fill="#09090b">DEFENSE</text>
  <text x="723" y="376" font-family="sans-serif" font-weight="900" font-size="60" fill="#09090b">${hero.defense}</text>

  <rect x="934" y="262" width="218" height="150" rx="24" fill="#2b35ff" />
  <text x="960" y="300" font-family="monospace" font-weight="700" font-size="14" fill="#ffffff">SPEED</text>
  <text x="960" y="376" font-family="sans-serif" font-weight="900" font-size="60" fill="#ffffff">${hero.speed}</text>

  <!-- Bottom Bar -->
  <rect x="460" y="432" width="692" height="146" rx="26" fill="#141418" stroke="#27272a" stroke-width="2" />
  <text x="492" y="486" font-family="monospace" font-weight="700" font-size="14" fill="#a1a1aa">RPG CLASS &amp; SIGNATURE WEAPON</text>
  <text x="492" y="534" font-family="sans-serif" font-weight="900" font-size="26" fill="#fafafa">${classText} • ${weaponText}</text>
</svg>`

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
  })
  const pngBuffer = resvg.render().asPng()

  return new Response(new Uint8Array(pngBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  })
}
