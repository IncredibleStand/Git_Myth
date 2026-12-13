import { readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { getDb } from '../shared/db'
import type { Config } from '@netlify/functions'
import { Resvg } from '@resvg/resvg-js'
import { deriveHeroStats } from '../shared/hero-stats'
import { computeRpgStats, levelForXp } from '../../shared/rpg'

export const config: Config = {
  path: '/api/og',
}

interface HeroRow {
  username: string
  name?: string | null
  avatar_url?: string
  hero_class: string
  signature_weapon?: string
  level: number
  xp: number
  commits_2026: number
  attack: number
  defense: number
  speed: number
  top_language?: string
  best_month?: string
  longest_streak?: number
  public_repos?: number
  followers?: number
  contribution_json?: string | null
  active_days?: number
  stars?: number
}

const FONT_FALLBACK_URL =
  'https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf'

const OCTOCAT_PATH =
  'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.084 1.84 1.236 1.84 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.418-1.305.762-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'

function mythBadgeSvg(x: number, y: number, size: number): string {
  const scale = (size * 0.62) / 24
  const inset = (size - 24 * scale) / 2
  const radius = size * 0.22
  const offset = size * 0.08
  return `<g transform="translate(${x} ${y}) rotate(6 ${size / 2} ${size / 2})">
    <rect x="${offset}" y="${offset}" width="${size}" height="${size}" rx="${radius}" fill="#070709" />
    <rect width="${size}" height="${size}" rx="${radius}" fill="#00FF00" stroke="#070709" stroke-width="${Math.max(2, size * 0.07)}" />
    <g transform="translate(${inset} ${inset}) scale(${scale})">
      <path d="${OCTOCAT_PATH}" fill="#070709" />
    </g>
  </g>`
}

let cachedFontBuffer: Buffer | null = null
let cachedFontPath: string | null = null
let cachedAvatar: { url: string; data: string | null } | null = null

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function seedFrom(text: string): number {
  let seed = 0
  for (let i = 0; i < text.length; i += 1) {
    seed = (seed * 31 + text.charCodeAt(i)) % 100000
  }
  return seed
}

function readLocalFont(): Buffer | null {
  const candidates: string[] = []
  if (typeof __dirname !== 'undefined') {
    candidates.push(resolve(__dirname, 'fonts/SpaceGrotesk-Bold.ttf'))
  }
  candidates.push(
    resolve(process.cwd(), 'netlify/functions/fonts/SpaceGrotesk-Bold.ttf'),
    resolve(process.cwd(), 'fonts/SpaceGrotesk-Bold.ttf')
  )
  for (const candidate of candidates) {
    try {
      return readFileSync(candidate)
    } catch {
      // Try the next location.
    }
  }
  return null
}

async function getFontBuffer(): Promise<Buffer | null> {
  if (cachedFontBuffer) return cachedFontBuffer
  const local = readLocalFont()
  if (local) {
    cachedFontBuffer = local
    return local
  }
  try {
    const res = await fetch(FONT_FALLBACK_URL)
    if (res.ok) {
      cachedFontBuffer = Buffer.from(await res.arrayBuffer())
      return cachedFontBuffer
    }
  } catch {
    // Fall through to system fonts.
  }
  return null
}

async function getFontPath(): Promise<string | null> {
  if (cachedFontPath) return cachedFontPath
  const buffer = await getFontBuffer()
  if (!buffer) return null
  const path = join(tmpdir(), 'gitmyth-SpaceGrotesk-Bold.ttf')
  writeFileSync(path, buffer)
  cachedFontPath = path
  return path
}

async function fetchAvatarDataUri(url: string | undefined): Promise<string | null> {
  if (!url) return null
  if (cachedAvatar && cachedAvatar.url === url) return cachedAvatar.data
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 3000)
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'GitMyth-2026' },
    })
    clearTimeout(timer)
    if (!res.ok) {
      cachedAvatar = { url, data: null }
      return null
    }
    const mime = res.headers.get('content-type') || 'image/png'
    const buffer = Buffer.from(await res.arrayBuffer())
    const data = `data:${mime};base64,${buffer.toString('base64')}`
    cachedAvatar = { url, data }
    return data
  } catch {
    cachedAvatar = { url, data: null }
    return null
  }
}

function fallbackHero(username: string): HeroRow {
  const clean = username.replace(/^@/, '').toLowerCase() || 'developer'
  const seed = seedFrom(clean)
  const commits = 320 + (seed % 900)
  const activeDays = 90 + (seed % 120)
  const longestStreak = 8 + (seed % 22)
  const stars = seed % 500
  const rpg = computeRpgStats({
    commits2026: commits,
    activeDays,
    longestStreak,
    stars,
  })
  return {
    username: clean,
    avatar_url: `https://avatars.githubusercontent.com/${encodeURIComponent(clean)}?s=240`,
    hero_class: 'Code Vanguard',
    signature_weapon: 'Mainline Blade',
    commits_2026: commits,
    active_days: activeDays,
    longest_streak: longestStreak,
    stars,
    top_language: 'TypeScript',
    best_month: 'August',
    ...rpg,
  }
}

function brandCardSvg(): string {
  const t = (
    x: number,
    y: number,
    size: number,
    fill: string,
    weight: number,
    content: string,
    extra = ''
  ) =>
    `<text x="${x}" y="${y}" font-family="Space Grotesk" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra}>${escapeXml(content)}</text>`

  const matrix: string[] = []
  for (let row = 0; row < 12; row += 1) {
    for (let col = 0; col < 20; col += 1) {
      const opacity = 0.05 + (((row * 7 + col * 3) % 5) / 4) * 0.13
      matrix.push(
        `<rect x="${700 + col * 22}" y="${60 + row * 24}" width="14" height="14" rx="3" fill="#00FF00" opacity="${opacity.toFixed(2)}" />`
      )
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#070709" />
  <rect x="20" y="20" width="1160" height="590" rx="28" fill="#070709" stroke="#27272a" stroke-width="2" />

  ${mythBadgeSvg(76, 52, 44)}
  ${t(134, 84, 28, '#fafafa', 700, 'GitMyth 2026')}

  ${t(76, 220, 78, '#ffffff', 800, 'Code is')}
  ${t(76, 296, 78, '#00FF00', 800, 'Mythology.')}

  ${t(76, 360, 24, '#A1A1AA', 500, 'Enter any GitHub handle.')}
  ${t(76, 394, 24, '#A1A1AA', 500, 'Watch your 2026 as an RPG story.')}
  ${t(76, 428, 24, '#A1A1AA', 500, 'Get a card to share.')}

  <rect x="76" y="490" width="330" height="54" rx="27" fill="#00FF00" />
  ${t(100, 525, 18, '#070709', 700, 'gitmyth.netlify.app')}
  <path d="M298 508 L314 517 L298 526 Z" fill="#070709" />

  ${matrix.join('')}

  <g transform="rotate(-5 830 280)">
    <rect x="720" y="140" width="220" height="280" rx="24" fill="#FF2A85" stroke="#070709" stroke-width="3" />
    ${t(748, 190, 14, '#09090b', 700, 'TOTAL COMMITS')}
    ${t(748, 280, 64, '#09090b', 800, '4,856')}
    ${t(748, 330, 14, '#09090b', 700, 'SHIPPED IN 2026')}
  </g>

  <g transform="rotate(4 960 340)">
    <rect x="860" y="220" width="240" height="300" rx="24" fill="#00FF00" stroke="#070709" stroke-width="3" />
    <rect x="884" y="244" width="192" height="120" rx="18" fill="#0D0D12" />
    ${t(900, 280, 13, '#fafafa', 700, 'LONGEST STREAK')}
    ${t(900, 330, 40, '#00FF00', 800, '27d')}
    ${t(900, 390, 13, '#09090b', 700, 'RPG CLASS')}
    ${t(900, 420, 20, '#09090b', 800, 'Chronomancer')}
    ${t(900, 480, 13, '#09090b', 700, '2026 EDITION')}
  </g>

  ${t(1124, 594, 13, '#71717a', 700, 'POWERED BY NETLIFY', 'text-anchor="end"')}
</svg>`
}

async function renderPng(svg: string): Promise<Response> {
  const fontPath = await getFontPath()
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font: {
      fontFiles: fontPath ? [fontPath] : [],
      loadSystemFonts: false,
      defaultFontFamily: 'Space Grotesk',
    },
  })
  const pngBuffer = resvg.render().asPng()

  return new Response(new Uint8Array(pngBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=300, s-maxage=600',
    },
  })
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const rawUser =
    url.searchParams.get('u') ||
    url.searchParams.get('username') ||
    url.searchParams.get('user') ||
    ''
  const userParam = rawUser.trim().replace(/^@/, '').toLowerCase()
  const challengerParam = (url.searchParams.get('challenger') || '').trim().toLowerCase()
  const opponentParam = (url.searchParams.get('opponent') || '').trim().toLowerCase()

  if (!userParam && !challengerParam) {
    return renderPng(brandCardSvg())
  }

  let hero = fallbackHero(userParam || challengerParam || 'torvalds')
  let monthActivity: number[] | null = null
  let foundInDb = false

  try {
    const db = getDb()
    const target = userParam || challengerParam
    if (target) {
      const rows = (await db.sql`
        SELECT username, avatar_url, hero_class, signature_weapon, level, xp, commits_2026, attack, defense, speed, top_language, public_repos, followers, contribution_json, active_days, stars, longest_streak, best_month
        FROM developers
        WHERE LOWER(username) = ${target}
        LIMIT 1
      `) as HeroRow[]
      if (rows.length > 0) {
        foundInDb = true
        const row = rows[0]
        const extra = deriveHeroStats({
          username: row.username,
          commits2026: row.commits_2026 || 0,
          publicRepos: row.public_repos || 0,
          followers: row.followers || 0,
        })
        hero = { ...hero, ...row, ...extra }
        hero = {
          ...hero,
          ...computeRpgStats({
            commits2026: Number(row.commits_2026) || 0,
            activeDays: Number(row.active_days) || Number(extra.active_days) || 0,
            longestStreak:
              Number(row.longest_streak) || Number(extra.longest_streak) || 0,
            stars: Number(row.stars) || 0,
          }),
          level: levelForXp(Number(row.xp) || 0),
          xp: Number(row.xp) || 0,
        }
        if (row.contribution_json) {
          try {
            const weeks = JSON.parse(row.contribution_json) as {
              date: string
              count: number
            }[][]
            monthActivity = Array.from({ length: 12 }, (_, month) =>
              weeks
                .flat()
                .filter(
                  (day) =>
                    day.date.startsWith('2026') &&
                    new Date(`${day.date}T00:00:00Z`).getUTCMonth() === month
                )
                .reduce((sum, day) => sum + day.count, 0)
            )
          } catch {
            monthActivity = null
          }
        }
      }
    }
  } catch (err) {
    console.error('[DB ERROR]', err)
    // Use the fallback hero when the database is unavailable.
  }

  if (userParam && !foundInDb) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 2500)
      const ghRes = await fetch(
        `https://api.github.com/users/${encodeURIComponent(userParam)}`,
        {
          headers: {
            'User-Agent': 'GitMyth-2026',
            Accept: 'application/vnd.github+json',
          },
          signal: controller.signal,
        }
      )
      clearTimeout(timer)
      if (ghRes.ok) {
        const gh = (await ghRes.json()) as {
          login: string
          name: string | null
          avatar_url: string
          public_repos: number
          followers: number
        }
        hero = {
          ...hero,
          username: gh.login.toLowerCase(),
          avatar_url: gh.avatar_url,
          name: gh.name || gh.login,
          public_repos: gh.public_repos,
          followers: gh.followers,
        }
      }
    } catch {
      // Keep the deterministic fallback stats for this handle.
    }
  }

  const username = hero.username
  const seed = seedFrom(username)
  const avatarUrl =
    hero.avatar_url ||
    `https://avatars.githubusercontent.com/${encodeURIComponent(username)}?s=240`
  const avatarData =
    (await fetchAvatarDataUri(avatarUrl)) ??
    (await fetchAvatarDataUri(
      `https://github.com/${encodeURIComponent(username)}.png`
    ))
  const initials = username.slice(0, 2).toUpperCase()

  const t = (
    x: number,
    y: number,
    size: number,
    fill: string,
    weight: number,
    content: string,
    extra = ''
  ) =>
    `<text x="${x}" y="${y}" font-family="Space Grotesk" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra}>${escapeXml(content)}</text>`

  const activityDots = Array.from({ length: 12 }, (_, index) => {
    const maxActivity = monthActivity
      ? Math.max(1, ...monthActivity)
      : 1
    const opacity = monthActivity
      ? 0.15 + (monthActivity[index] / maxActivity) * 0.85
      : 0.2 + (((index * 7 + seed) % 9) / 9) * 0.8
    return `<circle cx="${56 + index * 16}" cy="214" r="4.5" fill="#00FF00" opacity="${opacity.toFixed(2)}" />`
  }).join('')

  const miniBars = Array.from({ length: 18 }, (_, index) => {
    const height = 14 + ((index * 13 + seed) % 34)
    return `<rect x="${492 + index * 16}" y="${204 - height}" width="10" height="${height}" rx="3" fill="#09090b" opacity="${(0.22 + (index % 4) * 0.16).toFixed(2)}" />`
  }).join('')

  const handleLength = username.length
  const handleFit =
    handleLength > 14
      ? 'textLength="300" lengthAdjust="spacingAndGlyphs"'
      : ''

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <clipPath id="avatarClip">
      <rect x="48" y="48" width="88" height="88" rx="20" />
    </clipPath>
  </defs>

  <rect width="1200" height="630" fill="#09090b" />
  <rect x="20" y="20" width="1160" height="590" rx="28" fill="#09090b" stroke="#27272a" stroke-width="2" />

  ${avatarData
    ? `<image href="${avatarData}" x="48" y="48" width="88" height="88" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatarClip)" />`
    : `<rect x="48" y="48" width="88" height="88" rx="20" fill="#00FF00" />${t(92, 100, 30, '#09090b', 700, initials, 'text-anchor="middle"')}`}
  <rect x="48" y="48" width="88" height="88" rx="20" fill="none" stroke="#3f3f46" stroke-width="2" />

  ${t(152, 84, 32, '#fafafa', 700, `@${username}`, handleFit)}
  ${t(152, 116, 15, '#a1a1aa', 500, "GITMYTH '26 • 2026 Year in Code")}
  ${t(48, 176, 16, '#fafafa', 700, `LVL ${hero.level} • ${hero.hero_class}`)}
  ${t(48, 198, 9, '#a1a1aa', 700, 'LIVE 2026 ACTIVITY')}
  ${activityDots}
  ${mythBadgeSvg(48, 544, 24)}
  ${t(80, 566, 14, '#71717a', 500, 'gitmyth.netlify.app')}

  <rect x="460" y="48" width="336" height="180" rx="26" fill="#00FF00" />
  ${t(488, 84, 14, '#09090b', 700, 'COMMITS')}
  ${t(488, 156, 64, '#09090b', 800, hero.commits_2026.toLocaleString())}
  ${miniBars}

  <rect x="816" y="48" width="336" height="180" rx="26" fill="#ff3898" />
  ${t(844, 84, 14, '#09090b', 700, 'STREAK')}
  ${t(844, 156, 64, '#09090b', 800, `${hero.longest_streak ?? 14}d`)}
  ${t(844, 186, 13, '#09090b', 700, 'days in a row')}

  <rect x="460" y="248" width="220" height="150" rx="24" fill="#cbb2fe" />
  ${t(484, 286, 12, '#09090b', 700, 'BEST MONTH')}
  ${t(484, 352, 28, '#09090b', 800, hero.best_month ?? 'August')}

  <rect x="696" y="248" width="220" height="150" rx="24" fill="#ff5a1f" />
  ${t(720, 286, 12, '#09090b', 700, 'XP POWER')}
  ${t(720, 352, 26, '#09090b', 800, hero.xp.toLocaleString())}

  <rect x="932" y="248" width="220" height="150" rx="24" fill="#2563eb" />
  ${t(956, 286, 12, '#ffffff', 700, 'ATTACK / SPD')}
  ${t(956, 352, 28, '#ffffff', 800, `${hero.attack} / ${hero.speed}`)}

  <rect x="460" y="416" width="692" height="166" rx="26" fill="#141418" stroke="#27272a" stroke-width="2" />
  ${t(488, 454, 12, '#a1a1aa', 700, 'TOP LANGUAGE')}
  ${t(488, 504, 34, '#fafafa', 800, hero.top_language ?? 'TypeScript')}
  ${t(1124, 558, 13, '#fafafa', 700, 'POWERED BY NETLIFY', 'text-anchor="end"')}
</svg>`

  return renderPng(svg)
}
