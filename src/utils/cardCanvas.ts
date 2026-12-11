import type { Hero } from '../types'

export type CardStyle = 'BENTO' | 'POSTER' | 'HEADLINE'
export type CardAspect = 'story' | 'square' | 'wide'

export interface CardTheme {
  id: string
  name: string
  accent: string
  accentText: string
}

export const CARD_THEMES: CardTheme[] = [
  { id: 'lime', name: 'Acid Lime', accent: '#ccff33', accentText: '#09090b' },
  { id: 'green', name: 'Electric Green', accent: '#38e54d', accentText: '#09090b' },
  { id: 'pink', name: 'Hot Pink', accent: '#ff3898', accentText: '#09090b' },
  { id: 'lavender', name: 'Soft Lavender', accent: '#cbb2fe', accentText: '#09090b' },
  { id: 'gold', name: 'Obsidian Gold', accent: '#facc15', accentText: '#09090b' },
]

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

function drawCardContent(
  ctx: CanvasRenderingContext2D,
  hero: Hero,
  style: CardStyle,
  theme: CardTheme,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save()
  ctx.translate(x, y)

  const pad = Math.round(w * 0.065)

  // Outer card background
  if (style === 'POSTER') {
    ctx.fillStyle = theme.accent
  } else {
    ctx.fillStyle = '#0b0b0d'
  }
  roundRect(ctx, 0, 0, w, h, 36)
  ctx.fill()

  if (style !== 'POSTER') {
    ctx.strokeStyle = '#27272a'
    ctx.lineWidth = 3
    roundRect(ctx, 0, 0, w, h, 36)
    ctx.stroke()
  }

  const fg = style === 'POSTER' ? theme.accentText : '#fafafa'
  const muted = style === 'POSTER' ? 'rgba(9,9,11,0.72)' : '#a1a1aa'

  // Header
  ctx.fillStyle = style === 'POSTER' ? '#09090b' : theme.accent
  roundRect(ctx, pad, pad, 76, 76, 20)
  ctx.fill()
  ctx.fillStyle = style === 'POSTER' ? '#ffffff' : theme.accentText
  ctx.font = 'bold 28px monospace'
  ctx.fillText(hero.username.slice(0, 2).toUpperCase(), pad + 18, pad + 48)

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
  } else if (style === 'POSTER') {
    const rows = [
      { label: 'COMMITS', val: hero.commits_2026.toLocaleString() },
      { label: 'RPG CLASS', val: hero.hero_class },
      { label: 'POWER LEVEL', val: `${hero.xp.toLocaleString()} XP` },
    ]
    let ry = pad + 140
    for (const r of rows) {
      ctx.fillStyle = '#09090b'
      ctx.fillRect(pad, ry, w - pad * 2, 2)
      ctx.font = 'bold 16px monospace'
      ctx.fillText(r.label, pad, ry + 42)
      ctx.font = '900 42px sans-serif'
      ctx.fillText(r.val, pad, ry + 100)
      ry += 145
    }
  } else {
    // HEADLINE
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 26px sans-serif'
    ctx.fillText('This year I shipped', pad, pad + 138)
    ctx.fillStyle = theme.accent
    ctx.font = '900 88px sans-serif'
    ctx.fillText(hero.commits_2026.toLocaleString(), pad, pad + 230)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText('commits.', pad, pad + 274)

    const gridY = pad + 314
    const halfW = (w - pad * 2 - 14) / 2
    const boxes = [
      { label: 'CLASS', val: hero.hero_class, filled: true },
      { label: 'WEAPON', val: hero.signature_weapon, filled: false },
      { label: 'POWER', val: `LVL ${hero.level}`, filled: false },
      { label: 'XP', val: hero.xp.toLocaleString(), filled: true },
    ]
    boxes.forEach((b, i) => {
      const bx = pad + (i % 2) * (halfW + 14)
      const by = gridY + Math.floor(i / 2) * 124
      if (b.filled) {
        ctx.fillStyle = theme.accent
        roundRect(ctx, bx, by, halfW, 110, 20)
        ctx.fill()
      } else {
        ctx.strokeStyle = theme.accent
        ctx.lineWidth = 2
        roundRect(ctx, bx, by, halfW, 110, 20)
        ctx.stroke()
      }
      ctx.fillStyle = b.filled ? theme.accentText : '#a1a1aa'
      ctx.font = 'bold 14px monospace'
      ctx.fillText(b.label, bx + 18, by + 30)
      ctx.fillStyle = b.filled ? theme.accentText : '#ffffff'
      ctx.font = 'bold 18px sans-serif'
      drawWrappedText(ctx, b.val, bx + 18, by + 62, halfW - 36, 22, 2)
    })
  }

  // Footer
  ctx.fillStyle = muted
  ctx.font = 'bold 16px monospace'
  ctx.fillText('commit-quest.netlify.app', pad, h - pad + 10)
  ctx.fillStyle = fg
  ctx.fillText('POWERED BY NETLIFY', w - pad - 200, h - pad + 10)

  ctx.restore()
}

export function renderHeroCardCanvas(
  hero: Hero,
  options: { style: CardStyle; theme: CardTheme; aspect: CardAspect }
): HTMLCanvasElement {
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
      1400
    )
  } else {
    const cardW = 680
    const cardH = 880
    const cardX = (dims.w - cardW) / 2
    const cardY = (dims.h - cardH) / 2
    const fontSize = options.aspect === 'square' ? 180 : 280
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
      cardH
    )
  }

  return canvas
}
