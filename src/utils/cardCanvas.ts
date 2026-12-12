import type { Hero } from '../types'

export type CardStyle = 'BENTO' | 'POSTER' | 'HEADLINE' | 'OG' | 'BANNER'
export type CardAspect = 'story' | 'square' | 'wide'

export interface CardTheme {
  id: string
  name: string
  accent: string
  accentText: string
}

export const CARD_THEMES: CardTheme[] = [
  { id: 'lime', name: 'Acid Lime', accent: '#00FF00', accentText: '#09090b' },
  { id: 'cyan', name: 'Electric Cyan', accent: '#00E5FF', accentText: '#09090b' },
  { id: 'pink', name: 'Hot Pink', accent: '#ff3898', accentText: '#09090b' },
  { id: 'lavender', name: 'Soft Lavender', accent: '#cbb2fe', accentText: '#09090b' },
  { id: 'gold', name: 'Obsidian Gold', accent: '#facc15', accentText: '#09090b' },
]

const OCTOCAT_PATH =
  'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.084 1.84 1.236 1.84 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.418-1.305.762-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'

let cachedOctocatPath: Path2D | null = null

function getOctocatPath(): Path2D {
  if (!cachedOctocatPath) cachedOctocatPath = new Path2D(OCTOCAT_PATH)
  return cachedOctocatPath
}

function drawMythBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  ctx.save()
  ctx.translate(x + size / 2, y + size / 2)
  ctx.rotate((6 * Math.PI) / 180)
  const radius = size * 0.22
  const offset = size * 0.08

  ctx.fillStyle = '#070709'
  roundRect(ctx, -size / 2 + offset, -size / 2 + offset, size, size, radius)
  ctx.fill()

  ctx.fillStyle = '#00FF00'
  roundRect(ctx, -size / 2, -size / 2, size, size, radius)
  ctx.fill()

  ctx.strokeStyle = '#070709'
  ctx.lineWidth = Math.max(1.5, size * 0.07)
  roundRect(ctx, -size / 2, -size / 2, size, size, radius)
  ctx.stroke()

  const scale = (size * 0.62) / 24
  ctx.translate(-12 * scale, -12 * scale)
  ctx.scale(scale, scale)
  ctx.fillStyle = '#070709'
  ctx.fill(getOctocatPath())
  ctx.restore()
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.closePath()
}

function loadAvatar(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url || typeof Image === 'undefined') {
      resolve(null)
      return
    }
    const image = new Image()
    image.crossOrigin = 'anonymous'
    const timer = window.setTimeout(() => resolve(null), 4000)
    image.onload = () => {
      window.clearTimeout(timer)
      resolve(image)
    }
    image.onerror = () => {
      window.clearTimeout(timer)
      resolve(null)
    }
    image.src = url
  })
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current)
      current = word
      if (lines.length >= maxLines) break
    } else {
      current = test
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current)
  }

  lines.forEach((line, i) => {
    ctx.fillText(line, x, y + i * lineHeight)
  })
}

function dotMatrix(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  cols: number,
  rows: number,
  color: string,
  seed: number
) {
  const cell = w / cols
  const size = Math.max(2, cell * 0.58)
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const intensity = ((col * 7 + row * 13 + seed) % 6) / 5
      ctx.globalAlpha = 0.12 + intensity * 0.88
      ctx.fillStyle = color
      roundRect(
        ctx,
        x + col * cell + (cell - size) / 2,
        y + row * (size + 3),
        size,
        size,
        2
      )
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}

function miniBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
  color: string,
  seed: number
) {
  const barW = (w - (count - 1) * 4) / count
  for (let i = 0; i < count; i += 1) {
    const ratio = 0.25 + (((i * 13 + seed) % 10) / 10) * 0.75
    const barH = h * ratio
    ctx.globalAlpha = 0.55 + (i % 3) * 0.2
    ctx.fillStyle = color
    roundRect(ctx, x + i * (barW + 4), y + (h - barH), barW, barH, 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawCardContent(
  ctx: CanvasRenderingContext2D,
  hero: Hero,
  style: CardStyle,
  theme: CardTheme,
  x: number,
  y: number,
  w: number,
  h: number,
  avatar: HTMLImageElement | null
) {
  ctx.save()
  ctx.translate(x, y)

  const pad = Math.round(w * 0.065)

  // Outer card background
  if (style === 'POSTER') {
    ctx.fillStyle = theme.accent
  } else if (style === 'OG') {
    ctx.fillStyle = '#0f1117'
  } else {
    ctx.fillStyle = '#0b0b0d'
  }
  roundRect(ctx, 0, 0, w, h, 36)
  ctx.fill()

  if (style !== 'POSTER') {
    ctx.strokeStyle = style === 'OG' ? '#1f2937' : '#27272a'
    ctx.lineWidth = 3
    roundRect(ctx, 0, 0, w, h, 36)
    ctx.stroke()
  }

  const fg = style === 'POSTER' ? theme.accentText : '#fafafa'
  const muted = style === 'POSTER' ? 'rgba(9,9,11,0.72)' : '#a1a1aa'
  const rank = Math.max(1, Math.min(18, Math.round(16 - hero.level / 6)))

  // Header avatar
  ctx.save()
  roundRect(ctx, pad, pad, 76, 76, 20)
  ctx.clip()
  if (avatar) {
    const scale = Math.max(76 / avatar.width, 76 / avatar.height)
    const drawWidth = avatar.width * scale
    const drawHeight = avatar.height * scale
    ctx.drawImage(
      avatar,
      pad + (76 - drawWidth) / 2,
      pad + (76 - drawHeight) / 2,
      drawWidth,
      drawHeight
    )
  } else {
    ctx.fillStyle = style === 'POSTER' ? '#09090b' : theme.accent
    ctx.fillRect(pad, pad, 76, 76)
    ctx.fillStyle = style === 'POSTER' ? '#ffffff' : theme.accentText
    ctx.font = 'bold 28px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(hero.username.slice(0, 2).toUpperCase(), pad + 38, pad + 40)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
  }
  ctx.restore()

  ctx.fillStyle = fg
  ctx.font = 'bold 34px sans-serif'
  ctx.fillText('My 2026', pad + 96, pad + 36)
  ctx.fillStyle = muted
  ctx.font = 'bold 20px monospace'
  ctx.fillText(`@${hero.username} • LVL ${hero.level}`, pad + 96, pad + 66)

  if (style === 'BENTO') {
    const topY = pad + 108
    const halfW = (w - pad * 2 - 16) / 2

    // Commits tile
    ctx.fillStyle = theme.accent
    roundRect(ctx, pad, topY, halfW, 170, 24)
    ctx.fill()
    ctx.fillStyle = theme.accentText
    ctx.font = 'bold 16px monospace'
    ctx.fillText('COMMITS', pad + 20, topY + 34)
    ctx.font = '900 58px sans-serif'
    ctx.fillText(hero.commits_2026.toLocaleString(), pad + 20, topY + 112)
    miniBars(ctx, pad + 20, topY + 124, halfW - 40, 30, 10, theme.accentText, hero.commits_2026)

    // Class tile
    ctx.fillStyle = '#ff3898'
    roundRect(ctx, pad + halfW + 16, topY, halfW, 170, 24)
    ctx.fill()
    ctx.fillStyle = '#09090b'
    ctx.font = 'bold 16px monospace'
    ctx.fillText('CLASS', pad + halfW + 36, topY + 34)
    ctx.font = '900 24px sans-serif'
    drawWrappedText(
      ctx,
      hero.hero_class,
      pad + halfW + 36,
      topY + 84,
      halfW - 40,
      30,
      2
    )

    // 3 stat tiles
    const midY = topY + 188
    const thirdW = (w - pad * 2 - 24) / 3
    const statTiles = [
      { label: 'ATK', val: hero.attack, bg: '#cbb2fe', color: '#09090b' },
      { label: 'DEF', val: hero.defense, bg: '#ff6319', color: '#09090b' },
      { label: 'SPD', val: hero.speed, bg: '#2b35ff', color: '#ffffff' },
    ]
    statTiles.forEach((st, i) => {
      const tx = pad + i * (thirdW + 12)
      ctx.fillStyle = st.bg
      roundRect(ctx, tx, midY, thirdW, 120, 22)
      ctx.fill()
      ctx.fillStyle = st.color
      ctx.font = 'bold 15px monospace'
      ctx.fillText(st.label, tx + 18, midY + 32)
      ctx.font = '900 42px sans-serif'
      ctx.fillText(String(st.val), tx + 18, midY + 90)
    })

    // Weapon & Power Level pill
    const barY = midY + 142
    ctx.strokeStyle = '#3f3f46'
    ctx.lineWidth = 2
    roundRect(ctx, pad, barY, w - pad * 2, 76, 38)
    ctx.stroke()
    ctx.fillStyle = '#a1a1aa'
    ctx.font = 'bold 16px monospace'
    ctx.fillText('POWER LEVEL', pad + 26, barY + 45)
    ctx.fillStyle = theme.accent
    ctx.font = 'bold 24px monospace'
    ctx.fillText(`${hero.xp.toLocaleString()} XP`, w - pad - 180, barY + 46)

    // Language mastery bar
    const extraY = barY + 96
    ctx.fillStyle = '#a1a1aa'
    ctx.font = 'bold 14px monospace'
    ctx.fillText('LANGUAGES', pad, extraY)
    ctx.textAlign = 'right'
    ctx.fillStyle = theme.accent
    ctx.fillText(hero.top_language, w - pad, extraY)
    ctx.textAlign = 'left'
    const langY = extraY + 14
    const langW = w - pad * 2
    ctx.fillStyle = '#27272a'
    roundRect(ctx, pad, langY, langW, 16, 8)
    ctx.fill()
    const languageSegments = [0.76, 0.14, 0.1]
    const languageColors = [theme.accent, '#cbb2fe', '#ff6319']
    let languageX = pad
    languageSegments.forEach((segment, index) => {
      ctx.fillStyle = languageColors[index]
      roundRect(
        ctx,
        languageX,
        langY,
        langW * segment - (index < 2 ? 3 : 0),
        16,
        8
      )
      ctx.fill()
      languageX += langW * segment
    })

    // Peak-moment tiles
    const tileY = langY + 40
    const tileW = (w - pad * 2 - 12) / 2
    const peakTiles = [
      { label: 'BEST MONTH', value: hero.best_month ?? 'August' },
      { label: 'BEST DAY', value: hero.best_day ?? 'Thursday' },
      { label: 'STREAK', value: `${hero.longest_streak ?? 14} DAYS` },
      { label: 'STARS', value: String(hero.stars ?? 0) },
    ]
    peakTiles.forEach((tile, index) => {
      const tx = pad + (index % 2) * (tileW + 12)
      const ty = tileY + Math.floor(index / 2) * 78
      ctx.fillStyle = '#18181d'
      roundRect(ctx, tx, ty, tileW, 68, 16)
      ctx.fill()
      ctx.strokeStyle = '#27272a'
      ctx.lineWidth = 1.5
      roundRect(ctx, tx, ty, tileW, 68, 16)
      ctx.stroke()
      ctx.fillStyle = '#71717a'
      ctx.font = 'bold 11px monospace'
      ctx.fillText(tile.label, tx + 14, ty + 22)
      ctx.fillStyle = '#fafafa'
      ctx.font = 'bold 22px sans-serif'
      ctx.fillText(tile.value, tx + 14, ty + 50)
    })

    if (h > 1100) {
      const heatY = tileY + 78 * 2 + 18
      ctx.fillStyle = '#71717a'
      ctx.font = 'bold 11px monospace'
      ctx.fillText('2026 CONTRIBUTIONS', pad, heatY)
      dotMatrix(
        ctx,
        pad,
        heatY + 12,
        w - pad * 2,
        30,
        4,
        theme.accent,
        hero.commits_2026
      )
    }
  } else if (style === 'POSTER') {
    const ink = '#09090b'
    const matrixY = pad + 108
    ctx.fillStyle = 'rgba(9,9,11,0.12)'
    roundRect(ctx, pad, matrixY, w - pad * 2, 96, 18)
    ctx.fill()
    dotMatrix(
      ctx,
      pad + 14,
      matrixY + 14,
      w - pad * 2 - 28,
      28,
      4,
      ink,
      hero.commits_2026
    )

    const midY = matrixY + 132
    const colW = (w - pad * 2 - 20) / 2
    ctx.fillStyle = ink
    ctx.font = 'bold 13px monospace'
    ctx.fillText('COMBAT STATS', pad, midY)
    ctx.fillText('PEAK MOMENTS', pad + colW + 20, midY)

    const combatRows = [
      ['ATTACK', hero.attack],
      ['DEFENSE', hero.defense],
      ['SPEED', hero.speed],
    ] as const
    combatRows.forEach(([label, value], index) => {
      const rowY = midY + 30 + index * 28
      ctx.font = 'bold 17px monospace'
      ctx.fillText(label, pad, rowY)
      ctx.textAlign = 'right'
      ctx.font = '900 22px sans-serif'
      ctx.fillText(String(value), pad + colW, rowY)
      ctx.textAlign = 'left'
    })

    const peakRows = [
      hero.best_month ?? 'August',
      hero.best_day ?? 'Thursday',
      `${hero.longest_streak ?? 14} DAY STREAK`,
    ]
    peakRows.forEach((peak, index) => {
      ctx.font = 'bold 18px sans-serif'
      ctx.fillText(peak, pad + colW + 20, midY + 30 + index * 28)
    })

    const dividerY = h - pad - 214
    ctx.fillStyle = ink
    ctx.fillRect(pad, dividerY, w - pad * 2, 3)

    const numerals = [
      ['COMMITS', hero.commits_2026.toLocaleString()],
      ['ATTACK', String(hero.attack)],
      ['XP', hero.xp.toLocaleString()],
    ] as const
    numerals.forEach(([label, value], index) => {
      const rowY = dividerY + 46 + index * 54
      ctx.font = 'bold 13px monospace'
      ctx.fillText(label, pad, rowY)
      ctx.textAlign = 'right'
      ctx.font = '900 44px sans-serif'
      ctx.fillText(value, w - pad, rowY)
      ctx.textAlign = 'left'
    })
  } else if (style === 'HEADLINE') {
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 26px sans-serif'
    ctx.fillText('This year I shipped', pad, pad + 138)
    ctx.fillStyle = theme.accent
    ctx.font = '900 88px sans-serif'
    ctx.fillText(hero.commits_2026.toLocaleString(), pad, pad + 230)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText(`commits. Top ${rank}% of devs.`, pad, pad + 274)

    const gridY = pad + 314
    const halfW = (w - pad * 2 - 14) / 2
    const boxes = [
      { label: 'RPG CLASS', val: hero.hero_class, filled: true },
      { label: 'WEAPON', val: hero.signature_weapon, filled: false },
      { label: 'ATTACK', val: String(hero.attack), filled: false },
      { label: 'DEFENSE', val: String(hero.defense), filled: false },
      { label: 'SPEED', val: String(hero.speed), filled: false },
      { label: 'TOTAL XP', val: hero.xp.toLocaleString(), filled: true },
    ]
    boxes.forEach((box, index) => {
      const bx = pad + (index % 2) * (halfW + 14)
      const by = gridY + Math.floor(index / 2) * 96
      if (box.filled) {
        ctx.fillStyle = theme.accent
        roundRect(ctx, bx, by, halfW, 84, 18)
        ctx.fill()
      } else {
        ctx.strokeStyle = theme.accent
        ctx.lineWidth = 2
        roundRect(ctx, bx, by, halfW, 84, 18)
        ctx.stroke()
      }
      ctx.fillStyle = box.filled ? theme.accentText : '#a1a1aa'
      ctx.font = 'bold 12px monospace'
      ctx.fillText(box.label, bx + 16, by + 26)
      ctx.fillStyle = box.filled ? theme.accentText : '#ffffff'
      ctx.font = 'bold 17px sans-serif'
      drawWrappedText(ctx, box.val, bx + 16, by + 54, halfW - 32, 20, 2)
    })

    const langY = gridY + 3 * 96 + 12
    ctx.fillStyle = '#a1a1aa'
    ctx.font = 'bold 12px monospace'
    ctx.fillText('LANGUAGES', pad, langY)
    ctx.textAlign = 'right'
    ctx.fillStyle = theme.accent
    ctx.fillText(hero.top_language, w - pad, langY)
    ctx.textAlign = 'left'
    const barY = langY + 12
    const barW = w - pad * 2
    ctx.fillStyle = '#27272a'
    roundRect(ctx, pad, barY, barW, 14, 7)
    ctx.fill()
    ctx.fillStyle = theme.accent
    roundRect(ctx, pad, barY, barW * 0.76, 14, 7)
    ctx.fill()
    ctx.fillStyle = '#cbb2fe'
    roundRect(ctx, pad + barW * 0.76, barY, barW * 0.14, 14, 7)
    ctx.fill()
    ctx.fillStyle = '#ff6319'
    roundRect(ctx, pad + barW * 0.9, barY, barW * 0.1, 14, 7)
    ctx.fill()
  } else if (style === 'OG') {
    const bannerY = pad + 108
    ctx.fillStyle = '#0a0a0f'
    roundRect(ctx, pad, bannerY, w - pad * 2, 120, 20)
    ctx.fill()
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 2
    roundRect(ctx, pad, bannerY, w - pad * 2, 120, 20)
    ctx.stroke()
    dotMatrix(
      ctx,
      pad + 18,
      bannerY + 18,
      w - pad * 2 - 36,
      26,
      5,
      theme.accent,
      hero.commits_2026
    )
    ctx.fillStyle = '#a1a1aa'
    ctx.font = 'bold 14px monospace'
    ctx.fillText(
      `${hero.commits_2026.toLocaleString()} contributions in 2026`,
      pad,
      bannerY + 152
    )

    const gridY = bannerY + 184
    const tileW = (w - pad * 2 - 12) / 2
    const metrics = [
      { label: 'RANK / LEVEL', value: `LVL ${hero.level}` },
      { label: 'XP POWER', value: hero.xp.toLocaleString() },
      { label: 'TOTAL COMMITS', value: hero.commits_2026.toLocaleString() },
      { label: 'ATTACK', value: String(hero.attack) },
      { label: 'DEFENSE', value: String(hero.defense) },
      { label: 'SPEED', value: String(hero.speed) },
      { label: 'TOP LANGUAGE', value: hero.top_language },
      { label: 'POWER CLASS', value: hero.hero_class },
    ]
    metrics.forEach((metric, index) => {
      const tx = pad + (index % 2) * (tileW + 12)
      const ty = gridY + Math.floor(index / 2) * 88
      ctx.fillStyle = '#141418'
      roundRect(ctx, tx, ty, tileW, 76, 16)
      ctx.fill()
      ctx.strokeStyle = '#27272a'
      ctx.lineWidth = 1.5
      roundRect(ctx, tx, ty, tileW, 76, 16)
      ctx.stroke()
      ctx.fillStyle = '#71717a'
      ctx.font = 'bold 11px monospace'
      ctx.fillText(metric.label, tx + 14, ty + 24)
      ctx.fillStyle = '#fafafa'
      ctx.font = 'bold 20px sans-serif'
      drawWrappedText(ctx, metric.value, tx + 14, ty + 52, tileW - 28, 20, 2)
    })
  } else {
    // BANNER
    ctx.fillStyle = '#fafafa'
    ctx.font = '900 62px sans-serif'
    ctx.fillText(`@${hero.username}`, pad, pad + 152)

    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 3
    ctx.font = '900 116px sans-serif'
    ctx.strokeText('2026', pad, pad + 274)

    const pills = [
      `${hero.commits_2026.toLocaleString()} COMMITS`,
      `${hero.xp.toLocaleString()} XP`,
      hero.hero_class,
    ]
    let pillX = pad
    const pillY = pad + 314
    pills.forEach((pill, index) => {
      ctx.font = 'bold 16px monospace'
      const pillW = ctx.measureText(pill).width + 32
      ctx.fillStyle = index === 2 ? theme.accent : '#18181d'
      roundRect(ctx, pillX, pillY, pillW, 40, 20)
      ctx.fill()
      ctx.fillStyle = index === 2 ? theme.accentText : '#fafafa'
      ctx.fillText(pill, pillX + 16, pillY + 26)
      pillX += pillW + 10
    })

    const langY = pillY + 72
    const barW = w - pad * 2
    ctx.fillStyle = '#27272a'
    roundRect(ctx, pad, langY, barW, 18, 9)
    ctx.fill()
    ctx.fillStyle = theme.accent
    roundRect(ctx, pad, langY, barW * 0.76, 18, 9)
    ctx.fill()
    ctx.fillStyle = '#cbb2fe'
    roundRect(ctx, pad + barW * 0.76, langY, barW * 0.14, 18, 9)
    ctx.fill()
    ctx.fillStyle = '#ff6319'
    roundRect(ctx, pad + barW * 0.9, langY, barW * 0.1, 18, 9)
    ctx.fill()

    ctx.fillStyle = '#a1a1aa'
    ctx.font = 'bold 16px monospace'
    ctx.fillText('TOTAL COMMITS', pad, h - pad - 90)
    ctx.textAlign = 'right'
    ctx.fillStyle = theme.accent
    ctx.font = '900 96px sans-serif'
    ctx.fillText(hero.commits_2026.toLocaleString(), w - pad, h - pad - 78)
    ctx.textAlign = 'left'
  }

  // Footer
  drawMythBadge(ctx, pad, h - pad - 8, 20)
  ctx.fillStyle = muted
  ctx.font = 'bold 14px monospace'
  ctx.fillText("GITMYTH '26 • GITMYTH.NETLIFY.APP", pad + 28, h - pad + 10)
  ctx.fillStyle = fg
  ctx.fillText('POWERED BY NETLIFY', w - pad - 200, h - pad + 10)

  ctx.restore()
}

export async function renderHeroCardCanvas(
  hero: Hero,
  options: { style: CardStyle; theme: CardTheme; aspect: CardAspect }
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  const dims =
    options.aspect === 'story'
      ? { w: 1080, h: 1920 }
      : options.aspect === 'square'
        ? { w: 1080, h: 1080 }
        : { w: 1440, h: 1080 }

  canvas.width = dims.w
  canvas.height = dims.h
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  const avatar = await loadAvatar(hero.avatar_url)

  // Backdrop
  ctx.fillStyle = '#09090b'
  ctx.fillRect(0, 0, dims.w, dims.h)

  if (options.aspect === 'story') {
    drawCardContent(
      ctx,
      hero,
      options.style,
      options.theme,
      90,
      260,
      900,
      1400,
      avatar
    )
  } else {
    const cardW = 680
    const cardH = 880
    const cardX = (dims.w - cardW) / 2
    const cardY = (dims.h - cardH) / 2
    const fontSize = options.aspect === 'square' ? 140 : 280
    const textY = dims.h / 2 + fontSize * 0.34

    // Symmetrical outlined "20" and "26" anchored to card edges
    ctx.save()
    ctx.globalAlpha = 0.28
    ctx.strokeStyle = options.theme.accent
    ctx.lineWidth = 3
    ctx.font = `900 ${fontSize}px sans-serif`
    ctx.textAlign = 'right'
    ctx.strokeText('20', cardX - 28, textY)
    ctx.textAlign = 'left'
    ctx.strokeText('26', cardX + cardW + 28, textY)
    ctx.restore()

    drawCardContent(
      ctx,
      hero,
      options.style,
      options.theme,
      cardX,
      cardY,
      cardW,
      cardH,
      avatar
    )
  }

  return canvas
}
