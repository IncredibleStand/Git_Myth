import type { ReactNode } from 'react'
import type { Hero } from '../types'
import type { CardStyle, CardTheme } from '../utils/cardCanvas'

interface HeroCardPreviewProps {
  hero: Hero
  style: CardStyle
  theme: CardTheme
  className?: string
}

function seedFrom(text: string) {
  let seed = 0
  for (let i = 0; i < text.length; i += 1) {
    seed = (seed * 31 + text.charCodeAt(i)) % 100000
  }
  return seed
}

function topPercent(level: number) {
  return Math.max(1, Math.min(18, Math.round(16 - level / 6)))
}

function ProfileLink({
  username,
  children,
  className = '',
  arrow = false,
}: {
  username: string
  children: ReactNode
  className?: string
  arrow?: boolean
}) {
  return (
    <a
      href={`https://github.com/${username}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => event.stopPropagation()}
      className={`group/cardgh ${className}`}
    >
      {children}
      {arrow && (
        <span
          aria-hidden="true"
          className="ml-1 inline-block opacity-0 transition-opacity group-hover/cardgh:opacity-100"
        >
          ↗
        </span>
      )}
    </a>
  )
}

function CardFooter({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={`mt-3 flex items-center justify-between font-mono text-[7px] uppercase ${dark ? 'text-black/55' : 'text-zinc-300'
        }`}
    >
      <span>GITMYTH &apos;26</span>
      <span className="mx-1">GITMYTH.NETLIFY.APP</span>
      <span className={dark ? 'font-bold text-black' : 'font-bold text-zinc-300'}>
        POWERED BY NETLIFY
      </span>
    </div>
  )
}

function ContributionGrid({
  seed,
  color,
  cols,
  rows,
  baseOpacity = 0.14,
}: {
  seed: number
  color: string
  cols: number
  rows: number
  baseOpacity?: number
}) {
  return (
    <div
      className="w-full"
      style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: cols * rows }).map((_, index) => {
        const intensity = ((index * 7 + seed) % 6) / 5
        return (
          <span key={index} className="p-[1px]">
            <span
              className="block h-1.5 w-full rounded-[2px]"
              style={{
                backgroundColor: color,
                opacity: baseOpacity + intensity * (1 - baseOpacity),
              }}
            />
          </span>
        )
      })}
    </div>
  )
}

function MiniBars({ seed, color }: { seed: number; color: string }) {
  return (
    <div className="mt-2 flex h-6 items-end">
      {Array.from({ length: 12 }).map((_, index) => {
        const height = 18 + ((index * 13 + seed) % 82)
        return (
          <span
            key={index}
            className="mr-1 h-full flex-1 rounded-t-[3px] last:mr-0"
            style={{ height: `${height}%`, backgroundColor: color }}
          />
        )
      })}
    </div>
  )
}

function MetricTile({
  label,
  value,
  className = '',
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div className={`rounded-2xl p-2.5 ${className}`}>
      <div className="font-mono text-[7px] font-bold uppercase opacity-70">
        {label}
      </div>
      <div className="mt-0.5 font-display text-sm font-extrabold leading-tight">
        {value}
      </div>
    </div>
  )
}

export function HeroCardPreview({
  hero,
  style,
  theme,
  className = '',
}: HeroCardPreviewProps) {
  const accent = theme.accent
  const seed = seedFrom(hero.username)
  const streak = hero.longest_streak ?? 14
  const activeDays = hero.active_days ?? 120
  const bestMonth = hero.best_month ?? 'August'
  const bestDay = hero.best_day ?? 'Thursday'
  const stars = hero.stars ?? 0
  const rank = topPercent(hero.level)
  const languages = [
    { name: hero.top_language, value: 76 },
    { name: hero.top_language === 'TypeScript' ? 'JavaScript' : 'TypeScript', value: 14 },
    { name: 'Other', value: 10 },
  ]

  if (style === 'BENTO') {
    return (
      <div className={`rounded-3xl border border-zinc-800 bg-[#141418] p-3.5 text-white ${className}`}>
        <div className="mb-3 flex items-center">
          <ProfileLink username={hero.username} className="mr-2.5 block shrink-0">
            <img
                  draggable={false}
              src={hero.avatar_url}
              alt={hero.username}
              className="h-10 w-10 rounded-2xl border border-zinc-700 object-cover"
            />
          </ProfileLink>
          <div className="min-w-0 flex-1">
            <div className="font-display text-sm font-extrabold leading-none">
              My 2026
            </div>
            <div className="mt-1 flex items-center">
              <ProfileLink
                username={hero.username}
                arrow
                className="mr-2 inline truncate font-mono text-[9px] text-zinc-200 hover:text-zinc-200"
              >
                @{hero.username}
              </ProfileLink>
              <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[8px] font-bold text-[#09090b]">
                LVL {hero.level}
              </span>
            </div>
          </div>
        </div>

        <div className="mb-2 grid grid-cols-2">
          <div
            className="mr-1 rounded-2xl p-2.5"
            style={{ backgroundColor: accent, color: theme.accentText }}
          >
            <div className="font-mono text-[7px] font-bold uppercase">Commits</div>
            <div className="font-display text-2xl font-extrabold leading-none">
              {hero.commits_2026.toLocaleString()}
            </div>
            <MiniBars seed={seed} color={theme.accentText} />
          </div>
          <div className="ml-1 rounded-2xl bg-[#ff3898] p-2.5 text-[#09090b]">
            <div className="font-mono text-[7px] font-bold uppercase">Streak</div>
            <div className="font-display text-2xl font-extrabold leading-none">
              {streak}
            </div>
            <div className="mt-1 font-mono text-[8px] font-bold">days in a row</div>
            <div className="mt-2 flex">
              {Array.from({ length: 7 }).map((_, index) => (
                <span key={index} className="mr-1 h-1.5 w-1.5 rounded-full bg-[#09090b] last:mr-0" />
              ))}
            </div>
          </div>
        </div>

        <div className="mb-2 grid grid-cols-3">
          <MetricTile label="Atk" value={String(hero.attack)} className="mr-1 bg-[#cbb2fe] text-[#09090b]" />
          <MetricTile label="Def" value={String(hero.defense)} className="mx-0.5 bg-[#ff6319] text-[#09090b]" />
          <MetricTile label="Spd" value={String(hero.speed)} className="ml-1 bg-[#2b35ff] text-white" />
        </div>

        <div className="mb-2 rounded-2xl border border-zinc-800 bg-black/25 p-2.5">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[7px] font-bold uppercase text-zinc-200">
            <span>Languages</span>
            <span>{hero.top_language}</span>
          </div>
          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            {languages.map((language, index) => (
              <span
                key={language.name}
                className={`h-full ${index < 2 ? 'mr-0.5' : ''}`}
                style={{
                  width: `${language.value}%`,
                  backgroundColor: index === 0 ? accent : index === 1 ? '#cbb2fe' : '#ff6319',
                }}
              />
            ))}
          </div>
          <div className="mt-1 flex items-center justify-between font-mono text-[7px] uppercase text-zinc-300">
            <span>{activeDays} active days</span>
            <span>{stars} stars</span>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-mono text-[8px]">
          <span className="text-zinc-200">POWER LEVEL</span>
          <strong style={{ color: accent }}>{hero.hero_class}</strong>
        </div>
        <CardFooter />
      </div>
    )
  }

  if (style === 'HEADLINE') {
    return (
      <div className={`rounded-3xl border border-zinc-800 bg-[#141418] p-3.5 text-white ${className}`}>
        <div className="mb-2 flex items-center justify-between">
          <div className="flex min-w-0 items-center">
            <ProfileLink username={hero.username} className="mr-2 block shrink-0">
              <img
                  draggable={false}
                src={hero.avatar_url}
                alt={hero.username}
                className="h-8 w-8 rounded-full border border-zinc-700 object-cover"
              />
            </ProfileLink>
            <ProfileLink
              username={hero.username}
              arrow
              className="inline truncate font-mono text-[10px] text-zinc-300 hover:text-white"
            >
              @{hero.username}
            </ProfileLink>
          </div>
          <span className="font-mono text-[9px] text-zinc-300">2026</span>
        </div>

        <div className="font-mono text-[9px] font-bold uppercase text-zinc-200">
          This year I shipped
        </div>
        <div
          className="my-0.5 font-display text-5xl font-extrabold leading-none tracking-tight"
          style={{ color: accent }}
        >
          {hero.commits_2026.toLocaleString()}
        </div>
        <div className="mb-2 font-display text-lg font-extrabold leading-tight">
          commits. Top {rank}% of devs.
        </div>

        <div className="grid grid-cols-2">
          {[
            { label: 'RPG CLASS', value: hero.hero_class },
            { label: 'WEAPON', value: hero.signature_weapon },
            { label: 'ATTACK', value: String(hero.attack) },
            { label: 'DEFENSE', value: String(hero.defense) },
            { label: 'SPEED', value: String(hero.speed) },
            { label: 'TOTAL XP', value: hero.xp.toLocaleString() },
          ].map((item, index) => (
            <div
              key={item.label}
              className={`mb-1.5 rounded-xl border border-zinc-700 p-2 ${index % 2 === 0 ? 'mr-1' : 'ml-1'
                }`}
            >
              <div className="font-mono text-[7px] font-bold uppercase text-zinc-300">
                {item.label}
              </div>
              <div className="mt-0.5 truncate font-display text-[11px] font-bold leading-tight">
                {item.value}
              </div>
            </div>
          ))}
        </div>
        <CardFooter />
      </div>
    )
  }

  if (style === 'POSTER') {
    return (
      <div
        className={`rounded-3xl p-3.5 ${className}`}
        style={{ backgroundColor: accent, color: theme.accentText }}
      >
        <div className="mb-2 flex items-center">
          <ProfileLink username={hero.username} className="mr-2.5 block shrink-0">
            <img
                  draggable={false}
              src={hero.avatar_url}
              alt={hero.username}
              className="h-9 w-9 rounded-xl border-2 border-[#09090b] object-cover"
            />
          </ProfileLink>
          <div className="min-w-0 flex-1">
            <div className="font-display text-base font-extrabold leading-none">My 2026</div>
            <ProfileLink
              username={hero.username}
              arrow
              className="mt-1 inline font-mono text-[9px] font-bold opacity-80 hover:opacity-100"
            >
              @{hero.username}
            </ProfileLink>
          </div>
          <span className="rounded-full border border-[#09090b] px-2 py-0.5 font-mono text-[8px] font-bold">
            LVL {hero.level}
          </span>
        </div>

        <div className="mb-2 rounded-xl border-2 border-[#09090b] p-2">
          <ContributionGrid seed={seed} color={theme.accentText} cols={24} rows={4} baseOpacity={0.12} />
        </div>

        <div className="mb-2 grid grid-cols-2">
          <div className="mr-1.5 border-t-2 border-[#09090b] py-1.5">
            <div className="font-mono text-[7px] font-bold uppercase">Combat stats</div>
            <div className="mt-1 font-mono text-[9px] font-bold">
              ATK {hero.attack} • DEF {hero.defense}
            </div>
            <div className="font-mono text-[9px] font-bold">SPD {hero.speed}</div>
          </div>
          <div className="ml-1.5 border-t-2 border-[#09090b] py-1.5">
            <div className="font-mono text-[7px] font-bold uppercase">Peak moments</div>
            <div className="mt-1 font-mono text-[9px] font-bold">{bestMonth}</div>
            <div className="font-mono text-[9px] font-bold">{bestDay} • {streak}d</div>
          </div>
        </div>

        <div className="border-t-2 border-[#09090b] pt-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[8px] font-bold uppercase">Commits</span>
            <span className="font-display text-2xl font-extrabold leading-none">
              {hero.commits_2026.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[8px] font-bold uppercase">Attack</span>
            <span className="font-display text-2xl font-extrabold leading-none">{hero.attack}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[8px] font-bold uppercase">XP</span>
            <span className="font-display text-2xl font-extrabold leading-none">
              {hero.xp.toLocaleString()}
            </span>
          </div>
        </div>
        <CardFooter dark />
      </div>
    )
  }

  if (style === 'OG') {
    return (
      <div className={`rounded-3xl border border-zinc-800 bg-[#0f1117] p-3.5 text-white ${className}`}>
        <div className="mb-2 h-1 w-full rounded-full" style={{ backgroundColor: accent }} />
        <div className="mb-2 flex items-center">
          <ProfileLink username={hero.username} className="mr-2.5 block shrink-0">
            <img
                  draggable={false}
              src={hero.avatar_url}
              alt={hero.username}
              className="h-8 w-8 rounded-full border border-zinc-700 object-cover"
            />
          </ProfileLink>
          <div className="min-w-0">
            <ProfileLink
              username={hero.username}
              arrow
              className="inline truncate font-display text-sm font-extrabold hover:text-[#00FF00]"
            >
              @{hero.username}
            </ProfileLink>
            <div className="font-mono text-[8px] uppercase text-zinc-300">2026 Year in Code</div>
          </div>
        </div>

        <div className="mb-1.5 rounded-2xl border border-zinc-800 bg-black/30 p-2">
          <ContributionGrid seed={seed} color={accent} cols={26} rows={5} baseOpacity={0.08} />
        </div>
        <div className="mb-2 font-mono text-[8px] text-zinc-200">
          {hero.commits_2026.toLocaleString()} contributions in 2026
        </div>

        <div className="grid grid-cols-2">
          {[
            { label: 'RANK / LEVEL', value: `LVL ${hero.level}` },
            { label: 'XP POWER', value: hero.xp.toLocaleString() },
            { label: 'TOTAL COMMITS', value: hero.commits_2026.toLocaleString() },
            { label: 'ATTACK', value: String(hero.attack) },
            { label: 'DEFENSE', value: String(hero.defense) },
            { label: 'SPEED', value: String(hero.speed) },
            { label: 'TOP LANGUAGE', value: hero.top_language },
            { label: 'POWER CLASS', value: hero.hero_class },
          ].map((item, index) => (
            <div
              key={item.label}
              className={`mb-1.5 rounded-xl border border-zinc-800 bg-black/25 p-2 ${index % 2 === 0 ? 'mr-1' : 'ml-1'
                }`}
            >
              <div className="font-mono text-[6px] font-bold uppercase text-zinc-300">
                {item.label}
              </div>
              <div className="mt-0.5 truncate font-display text-[10px] font-bold">
                {item.value}
              </div>
            </div>
          ))}
        </div>
        <CardFooter />
      </div>
    )
  }

  // BANNER
  return (
    <div className={`overflow-hidden rounded-3xl border border-zinc-800 bg-[#09090b] p-3.5 text-white ${className}`}>
      <div className="mb-1 flex items-center justify-between font-mono text-[8px] uppercase text-zinc-300">
        <span>GitMyth '26</span>
        <ProfileLink username={hero.username} className="hover:text-white">
          @{hero.username}
        </ProfileLink>
      </div>
      <div className="font-display text-[clamp(1.4rem,7vw,2.4rem)] font-extrabold leading-none tracking-tight">
        <ProfileLink username={hero.username} arrow className="hover:text-[#00FF00]">
          @{hero.username}
        </ProfileLink>
      </div>
      <div
        className="my-1 font-display text-6xl font-extrabold leading-none tracking-tight text-transparent"
        style={{ WebkitTextStroke: `1.5px ${accent}` }}
      >
        2026
      </div>
      <div className="mb-2 flex flex-wrap font-mono text-[8px] font-bold uppercase">
        <span className="mr-2 mb-1 rounded-full bg-white/10 px-2 py-1">
          {hero.commits_2026.toLocaleString()} commits
        </span>
        <span className="mr-2 mb-1 rounded-full bg-white/10 px-2 py-1">
          {hero.xp.toLocaleString()} xp
        </span>
        <span className="mb-1 rounded-full px-2 py-1 text-[#09090b]" style={{ backgroundColor: accent }}>
          {hero.hero_class}
        </span>
      </div>
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
        {languages.map((language, index) => (
          <span
            key={language.name}
            className={`h-full ${index < 2 ? 'mr-0.5' : ''}`}
            style={{
              width: `${language.value}%`,
              backgroundColor: index === 0 ? accent : index === 1 ? '#cbb2fe' : '#ff6319',
            }}
          />
        ))}
      </div>
      <CardFooter />
    </div>
  )
}
