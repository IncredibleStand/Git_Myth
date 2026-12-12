interface EdgeContext {
  next: () => Promise<Response>
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function setMeta(
  html: string,
  attribute: 'property' | 'name',
  key: string,
  content: string
): string {
  const escaped = escapeHtml(content)
  const pattern = new RegExp(
    `(<meta[^>]*${attribute}=["']${key}["'][^>]*content=["'])[^"']*(["'])`,
    'i'
  )
  if (pattern.test(html)) {
    return html.replace(pattern, `$1${escaped}$2`)
  }
  return html.replace(
    '</head>',
    `  <meta ${attribute}="${key}" content="${escaped}" />\n</head>`
  )
}

export default async function handler(
  request: Request,
  context: EdgeContext
): Promise<Response> {
  const url = new URL(request.url)
  const vsMatch = url.pathname.match(/^\/vs\/([^/]+)/)
  const raw = vsMatch?.[1]
    ? decodeURIComponent(vsMatch[1])
    : url.searchParams.get('u')
  const username = raw?.trim().replace(/^@+/, '').toLowerCase()

  if (!username) {
    return context.next()
  }

  const response = await context.next()
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('text/html')) {
    return response
  }

  let html = await response.text()
  const isVs = Boolean(vsMatch)
  const title = isVs
    ? `Can you beat @${username} on GitMyth 2026?`
    : `@${username}'s 2026 GitMyth Chronicle`
  const description = `Explore @${username}'s 2026 commits, RPG class, and 3D contribution realm on GitMyth.`
  const shareUrl = `https://gitmyth.netlify.app/?u=${encodeURIComponent(username)}`
  const imageUrl = `https://gitmyth.netlify.app/api/og-card?u=${encodeURIComponent(username)}`

  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(title)}</title>`
  )
  html = setMeta(html, 'property', 'og:title', title)
  html = setMeta(html, 'property', 'og:description', description)
  html = setMeta(html, 'property', 'og:url', shareUrl)
  html = setMeta(html, 'property', 'og:image', imageUrl)
  html = setMeta(html, 'name', 'twitter:title', title)
  html = setMeta(html, 'name', 'twitter:description', description)
  html = setMeta(html, 'name', 'twitter:image', imageUrl)

  const headers = new Headers(response.headers)
  headers.delete('content-length')

  return new Response(html, { status: response.status, headers })
}
