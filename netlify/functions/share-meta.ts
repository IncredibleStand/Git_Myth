import { getDatabase } from '@netlify/database'

interface HeroMetaRow {
  username: string
  hero_class: string
  level: number
  commits_2026: number
}

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const heroMatch = url.pathname.match(/^\/hero\/([^/]+)/)
  const vsMatch = url.pathname.match(/^\/vs\/([^/]+)/)
  const battleMatch = url.pathname.match(/^\/battle\/([^/]+)\/([^/]+)/)

  let title = "CommitQuest '26 — 2026 Developer RPG & Unwrapped"
  let description =
    'Forge your 2026 GitHub history into an interactive RPG chronicle and head-to-head arena.'
  let ogImage = `${url.origin}/api/og?user=commit-quest`

  try {
    const db = getDatabase()
    if (heroMatch && heroMatch[1]) {
      const username = decodeURIComponent(heroMatch[1]).toLowerCase()
      ogImage = `${url.origin}/api/og?user=${encodeURIComponent(username)}`
      const rows = (await db.sql`
        SELECT username, hero_class, level, commits_2026
        FROM developers
        WHERE LOWER(username) = ${username}
        LIMIT 1
      `) as HeroMetaRow[]

      if (rows.length > 0) {
        const h = rows[0]
        title = `@${h.username} (${h.hero_class}) — CommitQuest 2026`
        description = `Level ${h.level} • ${h.commits_2026} commits shipped in 2026. View @${h.username}'s RPG chronicle.`
      } else {
        title = `@${username} — CommitQuest 2026`
      }
    } else if (vsMatch && vsMatch[1]) {
      const username = decodeURIComponent(vsMatch[1]).toLowerCase()
      title = `Can you beat @${username}? — CommitQuest 2026`
      description = `Compare your 2026 GitHub stats against @${username} and clash in the CommitQuest Arena.`
      ogImage = `${url.origin}/api/og?user=${encodeURIComponent(username)}`
    } else if (battleMatch && battleMatch[1] && battleMatch[2]) {
      const c = decodeURIComponent(battleMatch[1]).toLowerCase()
      const o = decodeURIComponent(battleMatch[2]).toLowerCase()
      title = `@${c} vs @${o} — CommitQuest 2026 Arena`
      description = `Head-to-head 2026 RPG duel between @${c} and @${o}.`
      ogImage = `${url.origin}/api/og?challenger=${encodeURIComponent(c)}&opponent=${encodeURIComponent(o)}`
    }
  } catch {
    // Fallback to default metadata
  }

  let html = `<!doctype html><html lang="en"><head><meta charset="UTF-8" /><title>${escapeAttr(title)}</title></head><body><div id="root"></div></body></html>`
  try {
    const indexRes = await fetch(`${url.origin}/index.html`)
    if (indexRes.ok) {
      html = await indexRes.text()
    }
  } catch {
    // Use minimal shell if index.html fetch fails
  }

  const metaTags = `
    <title>${escapeAttr(title)}</title>
    <meta name="description" content="${escapeAttr(description)}" />
    <meta property="og:title" content="${escapeAttr(title)}" />
    <meta property="og:description" content="${escapeAttr(description)}" />
    <meta property="og:image" content="${escapeAttr(ogImage)}" />
    <meta property="og:url" content="${escapeAttr(url.href)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttr(title)}" />
    <meta name="twitter:description" content="${escapeAttr(description)}" />
    <meta name="twitter:image" content="${escapeAttr(ogImage)}" />
  `

  const injected = html
    .replace(/<title>.*?<\/title>/i, '')
    .replace('</head>', `${metaTags}</head>`)

  return new Response(injected, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
    },
  })
}
