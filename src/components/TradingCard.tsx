import { useRef, useState } from 'react'
import { Download, Shield, Sword, Zap } from 'lucide-react'
import type { Hero } from '../types'

function StatBar({
  label,
  value,
  icon,
}: {
  label: string
  value: number
  icon: React.ReactNode
}) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div className="mb-3 last:mb-0">
      <div className="flex items-center justify-between text-xs font-mono font-bold uppercase mb-1">
        <span className="flex items-center">
          <span className="mr-1.5">{icon}</span>
          {label}
        </span>
        <span>{clamped}/99</span>
      </div>
      <div className="w-full h-3 bg-[#fafafa] border-2 border-[#09090b] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#09090b] rounded-full transition-all duration-500"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}

export function exportTradingCardPng(hero: Hero) {
  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 960
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Background
  ctx.fillStyle = '#fafafa'
  ctx.fillRect(0, 0, 720, 960)

  // Hard offset shadow
  ctx.fillStyle = '#09090b'
  ctx.fillRect(36, 36, 660, 900)

  // Card surface
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(24, 24, 660, 900)
  ctx.strokeStyle = '#09090b'
  ctx.lineWidth = 4
  ctx.strokeRect(24, 24, 660, 900)

  // Top badge
  ctx.fillStyle = '#09090b'
  ctx.fillRect(52, 52, 250, 34)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 16px monospace'
  ctx.fillText('COMMITQUEST 2026', 68, 75)

  // Level badge
  ctx.strokeStyle = '#09090b'
  ctx.lineWidth = 3
  ctx.strokeRect(520, 52, 136, 34)
  ctx.fillStyle = '#09090b'
  ctx.font = 'bold 16px monospace'
  ctx.fillText(`LVL ${hero.level}`, 552, 75)

  // Monogram box
  ctx.fillStyle = '#09090b'
  ctx.fillRect(52, 114, 110, 110)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 42px monospace'
  ctx.fillText(hero.username.slice(0, 2).toUpperCase(), 78, 184)

  // Identity
  ctx.fillStyle = '#09090b'
  ctx.font = 'bold 30px sans-serif'
  ctx.fillText(hero.name || hero.username, 184, 148)
  ctx.font = 'bold 18px monospace'
  ctx.fillStyle = '#52525b'
  ctx.fillText(`@${hero.username} • ${hero.top_language}`, 184, 178)
  ctx.fillStyle = '#09090b'
  ctx.font = 'bold 18px monospace'
  ctx.fillText(hero.hero_class.toUpperCase(), 184, 212)

  // Epithet
  ctx.font = 'italic 18px sans-serif'
  ctx.fillStyle = '#27272a'
  ctx.fillText(`"${hero.hero_title}"`, 52, 266)

  // XP Box
  ctx.fillStyle = '#fafafa'
  ctx.fillRect(52, 294, 604, 72)
  ctx.strokeStyle = '#09090b'
  ctx.lineWidth = 3
  ctx.strokeRect(52, 294, 604, 72)
  ctx.fillStyle = '#09090b'
  ctx.font = 'bold 16px monospace'
  ctx.fillText(`XP: ${hero.xp.toLocaleString()}`, 72, 326)
  ctx.fillText(`${hero.commits_2026} COMMITS (2026)`, 410, 326)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(72, 340, 564, 12)
  ctx.strokeRect(72, 340, 564, 12)
  ctx.fillStyle = '#09090b'
  ctx.fillRect(72, 340, Math.min(564, ((hero.xp % 1000) / 1000) * 564), 12)

  // Stat bars
  const stats = [
    { label: 'ATTACK', val: hero.attack, y: 416 },
    { label: 'DEFENSE', val: hero.defense, y: 492 },
    { label: 'SPEED', val: hero.speed, y: 568 },
  ]
  for (const s of stats) {
    const clamped = Math.min(100, Math.max(0, s.val))
    ctx.fillStyle = '#09090b'
    ctx.font = 'bold 16px monospace'
    ctx.fillText(s.label, 52, s.y)
    ctx.fillText(`${clamped}/99`, 598, s.y)
    ctx.fillStyle = '#fafafa'
    ctx.fillRect(52, s.y + 12, 604, 22)
    ctx.strokeRect(52, s.y + 12, 604, 22)
    ctx.fillStyle = '#09090b'
    ctx.fillRect(52, s.y + 12, (clamped / 100) * 604, 22)
  }

  // Signature Weapon
  ctx.fillStyle = '#fafafa'
  ctx.fillRect(52, 646, 604, 88)
  ctx.strokeRect(52, 646, 604, 88)
  ctx.fillStyle = '#52525b'
  ctx.font = 'bold 14px monospace'
  ctx.fillText('SIGNATURE WEAPON', 72, 676)
  ctx.fillStyle = '#09090b'
  ctx.font = 'bold 20px sans-serif'
  ctx.fillText(hero.signature_weapon, 72, 712)

  // Footer
  ctx.fillStyle = '#09090b'
  ctx.fillRect(52, 770, 604, 120)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 14px monospace'
  ctx.fillText('2027 QUEST PROPHECY', 72, 800)
  ctx.font = '15px sans-serif'
  const words = hero.quest_2027.split(' ')
  let line = ''
  let y = 830
  for (const w of words) {
    const test = line + w + ' '
    if (ctx.measureText(test).width > 560) {
      ctx.fillText(line, 72, y)
      line = w + ' '
      y += 22
    } else {
      line = test
    }
  }
  ctx.fillText(line, 72, y)

  const link = document.createElement('a')
  link.download = `commit-quest-2026-${hero.username}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

export function TradingCard({ hero }: { hero: Hero }) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sheenX: 50, sheenY: 50, active: false })

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 10,
      sheenX: px * 100,
      sheenY: py * 100,
      active: true,
    })
  }

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, sheenX: 50, sheenY: 50, active: false })
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: tilt.active ? 'transform 0.08s ease-out' : 'transform 0.35s ease-out',
      }}
      className="relative border-2 border-[#09090b] bg-white p-5 brutal-shadow rounded-3xl overflow-hidden"
    >
      {/* Subtle diagonal holographic sheen on hover */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: tilt.active ? 0.14 : 0,
          background: `radial-gradient(circle at ${tilt.sheenX}% ${tilt.sheenY}%, rgba(9,9,11,0.35), transparent 60%)`,
        }}
      />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <span className="inline-block px-2.5 py-1 bg-[#09090b] text-white font-mono text-[10px] font-bold uppercase rounded-full">
            2026 Trading Card
          </span>
          <span className="font-mono text-[11px] font-bold border border-[#09090b] px-2.5 py-1 bg-[#fafafa] rounded-full">
            LVL {hero.level}
          </span>
        </div>

        <div className="flex items-start mb-5">
          <img
            src={hero.avatar_url}
            alt={hero.username}
            className="w-20 h-20 border-2 border-[#09090b] mr-4 object-cover bg-[#fafafa] shrink-0 rounded-2xl"
          />
          <div className="min-w-0">
            <span className="inline-block px-2.5 py-1 bg-[#09090b] text-white font-mono text-xs font-bold uppercase mb-1 rounded-full">
              {hero.hero_class}
            </span>
            <h3 className="text-xl sm:text-2xl font-bold leading-tight truncate">
              {hero.name || hero.username}
            </h3>
            <p className="font-mono text-xs text-zinc-600 truncate">
              @{hero.username} • {hero.top_language}
            </p>
            <p className="text-xs font-semibold italic mt-1">
              &ldquo;{hero.hero_title}&rdquo;
            </p>
          </div>
        </div>

        {/* Level & XP */}
        <div className="p-3 border-2 border-[#09090b] bg-[#fafafa] mb-5 rounded-2xl">
          <div className="flex items-center justify-between font-mono text-xs font-bold mb-1">
            <span>LEVEL {hero.level}</span>
            <span>{hero.xp.toLocaleString()} XP</span>
          </div>
          <div className="w-full h-2.5 bg-white border border-[#09090b] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#09090b] rounded-full"
              style={{ width: `${Math.min(100, (hero.xp % 1000) / 10)}%` }}
            />
          </div>
          <div className="flex flex-wrap justify-between font-mono text-[11px] text-zinc-600 mt-2">
            <span className="mr-2">{hero.commits_2026} commits</span>
            <span className="mr-2">{hero.public_repos} repos</span>
            <span>{hero.followers} followers</span>
          </div>
        </div>

        {/* Combat Stats */}
        <div className="mb-5">
          <StatBar
            label="Attack"
            value={hero.attack}
            icon={<Sword className="w-3.5 h-3.5" />}
          />
          <StatBar
            label="Defense"
            value={hero.defense}
            icon={<Shield className="w-3.5 h-3.5" />}
          />
          <StatBar
            label="Speed"
            value={hero.speed}
            icon={<Zap className="w-3.5 h-3.5" />}
          />
        </div>

        {/* Signature Weapon */}
        <div className="p-3 border-2 border-[#09090b] bg-white mb-4 rounded-2xl">
          <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
            Signature Weapon
          </div>
          <div className="font-bold text-sm mt-0.5">{hero.signature_weapon}</div>
        </div>

        <button
          type="button"
          onClick={() => exportTradingCardPng(hero)}
          className="w-full py-2.5 border-2 border-[#09090b] bg-[#fafafa] hover:bg-[#09090b] hover:text-white font-mono text-xs font-bold uppercase flex items-center justify-center transition-colors cursor-pointer rounded-full"
        >
          <Download className="w-3.5 h-3.5 mr-1.5" />
          Download Card PNG
        </button>
      </div>
    </div>
  )
}
