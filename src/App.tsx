import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react'
import { Sparkles, Trophy } from 'lucide-react'
import { QuestRealm3D } from './components/QuestRealm3D'
import { HowItWorksPage } from './components/HowItWorksPage'
import { RateLimitWhy, isRateLimitMessage } from './components/RateLimitWhy'
import { StarfieldBg } from './components/StarfieldBg'
import { StoryDeckModal } from './components/StoryDeckModal'
import { VsChallengeView } from './components/VsChallengeView'
import { soundtrack } from './utils/soundtrack'
import { levelForXp } from '../shared/rpg'
import type { Hero, LeaderboardResponse } from './types'

interface Preset {
  handle: string
  heroClass: string
  language: string
  weapon: string
  level: number
  xp: number
}

interface MarqueeEntry {
  username: string
  avatar_url: string
  hero_class: string
  level: number
  xp: number
  top_language: string
}

const JUDGE_PRESETS: Preset[] = [
  {
    handle: 'biilmann',
    heroClass: 'Deploy Paladin',
    language: 'TypeScript',
    weapon: 'Edge Function Blade',
    level: 88,
    xp: 128400,
  },
  {
    handle: 'wadewegner',
    heroClass: 'Cloud Ranger',
    language: 'Go',
    weapon: 'Serverless Hammer',
    level: 84,
    xp: 119200,
  },
  {
    handle: 'torvalds',
    heroClass: 'Kernel Warden',
    language: 'C',
    weapon: 'Git Greatsword',
    level: 99,
    xp: 250000,
  },
  {
    handle: 'gaearon',
    heroClass: 'React Arcanist',
    language: 'JavaScript',
    weapon: 'Hooks Staff',
    level: 92,
    xp: 176800,
  },
]

const SECRET_ALIASES: Record<string, { handle: string; message: string }> = {
  netlify: { handle: 'netlify', message: 'Summoning the Netlify Architect…' },
  matt: { handle: 'biilmann', message: 'Summoning the Netlify Architect…' },
  wade: { handle: 'wadewegner', message: 'Summoning the Netlify Architect…' },
}

const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
]

const MYTH_LOOKS: { className: string; style: CSSProperties }[] = [
  {
    className: 'italic',
    style: { fontFamily: '"Playfair Display", serif', color: '#00FF00' },
  },
  {
    className: 'font-bold uppercase',
    style: {
      fontFamily: '"Space Grotesk", sans-serif',
      color: 'transparent',
      WebkitTextStroke: '1.5px #ffffff',
    },
  },
  {
    className: 'font-bold uppercase',
    style: {
      fontFamily: '"JetBrains Mono", monospace',
      color: '#ffffff',
    },
  },
  {
    className: 'font-extrabold uppercase',
    style: {
      fontFamily: '"Syne", sans-serif',
      color: 'transparent',
      WebkitTextStroke: '1.5px #00FF00',
    },
  },
]

const LEGEND_STORAGE_KEY = 'gitmyth_unwrapped_legends_v1'

function readStoredLegends(): Hero[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(LEGEND_STORAGE_KEY) || '[]'
    )
    return Array.isArray(parsed) ? (parsed as Hero[]) : []
  } catch {
    return []
  }
}

function writeStoredLegends(legends: Hero[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      LEGEND_STORAGE_KEY,
      JSON.stringify(legends.slice(0, 50))
    )
  } catch {
    // Storage can be unavailable in private mode.
  }
}

function mergeLegendLists(primary: Hero[], secondary: Hero[]): Hero[] {
  const byUser = new Map<string, Hero>()
  for (const item of [...primary, ...secondary]) {
    const key = item.username.toLowerCase()
    const existing = byUser.get(key)
    if (!existing) {
      byUser.set(key, item)
      continue
    }
    const itemXp = Number(item.xp || 0)
    const existingXp = Number(existing.xp || 0)
    const itemUpdated = Date.parse(item.updated_at ?? '') || 0
    const existingUpdated = Date.parse(existing.updated_at ?? '') || 0
    if (
      itemXp > existingXp ||
      (itemXp === existingXp && itemUpdated > existingUpdated)
    ) {
      byUser.set(key, item)
    }
  }
  return Array.from(byUser.values())
}

const FALLBACK_HERO: Hero = {
  username: 'biilmann',
  avatar_url: 'https://github.com/biilmann.png',
  name: 'Mathias Biilmann',
  public_repos: 124,
  followers: 3600,
  commits_2026: 1797,
  top_language: 'TypeScript',
  hero_class: 'Deploy Paladin',
  hero_title: 'Architect of the Edge',
  level: 88,
  xp: 128400,
  attack: 92,
  defense: 84,
  speed: 88,
  signature_weapon: 'Edge Function Blade',
  saga: 'A saga of shipped edges and improbable uptime.',
  roast: 'Once deployed on a Friday and called it a strategy.',
  quest_2027: 'To make the edge feel like home.',
  models_used: [],
  longest_streak: 27,
  active_days: 221,
  best_month: 'August',
  best_day: 'Thursday',
  stars: 281000,
  stats_2025: {
    commits: 720,
    longest_streak: 14,
    active_days: 129,
    best_month: 'December',
    best_day: 'Thursday',
    stars: 94000,
  },
}

function Magnetic({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  const handleMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return
    const element = ref.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const x = (event.clientX - rect.left - rect.width / 2) / rect.width
    const y = (event.clientY - rect.top - rect.height / 2) / rect.height
    element.style.transform = `translate(${x * 8}px, ${y * 6}px) rotate(${x * 2}deg)`
  }

  const reset = () => {
    if (ref.current) {
      ref.current.style.transform = 'translate(0px, 0px) rotate(0deg)'
    }
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      className={`transition-transform duration-200 ease-out ${className}`}
    >
      {children}
    </div>
  )
}

function MarqueePill({
  entry,
  onOpen,
}: {
  entry: MarqueeEntry
  onOpen: (username: string) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(entry.username)}
      className="mr-3 flex shrink-0 items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 transition-colors hover:border-[var(--accent)] hover:bg-white/[0.07]"
    >
      <img
        src={entry.avatar_url}
        alt=""
        className="mr-2 h-6 w-6 rounded-full border border-white/10 object-cover"
      />
      <span className="font-mono text-[11px] font-bold text-white">
        @{entry.username}
      </span>
      <span className="mx-2 text-[var(--accent)]">•</span>
      <span className="font-mono text-[9px] uppercase text-zinc-300">
        {entry.hero_class}
      </span>
      <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[9px] text-zinc-200">
        LVL {entry.level}
      </span>
      <span className="ml-2 font-mono text-[9px] font-bold text-[var(--accent)]">
        {entry.xp.toLocaleString()} XP
      </span>
    </button>
  )
}

const OCTOCAT_PATH =
  'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.084 1.84 1.236 1.84 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.418-1.305.762-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'

function GitMythLogo({
  size = 36,
  className = '',
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <g transform="rotate(6 32 32)">
        <rect x="12" y="12" width="44" height="44" rx="11" fill="#070709" />
        <rect
          x="6"
          y="6"
          width="44"
          height="44"
          rx="11"
          fill="#00FF00"
          stroke="#070709"
          strokeWidth="3"
        />
        <g transform="translate(13 13) scale(1.25)">
          <path d={OCTOCAT_PATH} fill="#070709" />
        </g>
      </g>
    </svg>
  )
}

function OverdriveBurst() {
  const particles = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => {
        const angle = (i / 42) * Math.PI * 2
        const distance = 80 + Math.random() * 280
        return {
          dx: Math.cos(angle) * distance,
          dy: Math.sin(angle) * distance,
          delay: Math.random() * 0.18,
          size: 4 + Math.random() * 8,
          color:
            i % 3 === 0 ? '#ff3898' : i % 3 === 1 ? '#ffffff' : '#ffd166',
        }
      }),
    []
  )

  return (
    <div className="pointer-events-none fixed inset-0 z-[55] overflow-hidden">
      {particles.map((particle, index) => (
        <span
          key={index}
          className="od-particle"
          style={
            {
              '--dx': `${particle.dx}px`,
              '--dy': `${particle.dy}px`,
              animationDelay: `${particle.delay}s`,
              width: particle.size,
              height: particle.size,
              backgroundColor: particle.color,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

const LOADING_PHASES = [
  {
    stage: 'SUMMONING 2026',
    headline: 'Reading your 2026 commits...',
    next: 'Next up: mapping your streak & peak months.',
  },
  {
    stage: 'FORGING MYTH',
    headline: 'Forging your RPG class...',
    next: 'Next up: calculating XP, stats & signature lore.',
  },
  {
    stage: 'INSCRIBING SAGA',
    headline: 'Inscribing your 2026 myth...',
    next: 'Next up: opening your 8-slide story deck.',
  },
]

const CONTRIBUTION_SHADES = [
  '#161b22',
  '#0e4429',
  '#196c3b',
  '#26a641',
  '#39d353',
]

function StoryLoadingCard({
  handle,
  onClose,
}: {
  handle: string
  onClose: () => void
}) {
  const [progress, setProgress] = useState(8)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((value) => {
        if (value >= 94) return value
        const step = value < 36 ? 4.2 : value < 73 ? 2.1 : 1
        return Math.min(94, value + step)
      })
    }, 180)
    return () => window.clearInterval(timer)
  }, [])

  const phaseIndex = progress <= 35 ? 0 : progress <= 72 ? 1 : 2
  const phase = LOADING_PHASES[phaseIndex]
  const seed = handle
    .split('')
    .reduce((total, character) => total + character.charCodeAt(0), 0)
  const activeCell = Math.min(29, Math.floor((progress / 100) * 30))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl">
      <div className="relative flex h-[640px] max-h-[calc(100dvh-2rem)] w-full max-w-[400px] flex-col overflow-y-auto rounded-[36px] border border-white/15 bg-[#0B0B0E] p-7 shadow-2xl sm:h-[680px] sm:max-w-[420px] sm:p-8">
        <div className="flex items-center">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#00FF00] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel loading"
            className="ml-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-zinc-300 hover:border-white hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center py-6">
          <div className="grid grid-cols-6">
            {Array.from({ length: 30 }).map((_, index) => {
              const isActive = index === activeCell
              const shade =
                CONTRIBUTION_SHADES[
                (index * 7 + seed) % CONTRIBUTION_SHADES.length
                ]
              return (
                <div key={index} className="p-1">
                  <div
                    className={`h-9 w-9 rounded-lg transition-all duration-300 sm:h-10 sm:w-10 ${isActive
                      ? '-rotate-6 scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0B0B0E]'
                      : ''
                      }`}
                    style={{ backgroundColor: isActive ? '#C6FF00' : shade }}
                  />
                </div>
              )
            })}
          </div>
        </div>

        <div className="mt-auto">
          <div className="mb-3 flex items-center justify-between font-['JetBrains_Mono'] text-[11px] uppercase tracking-[0.16em]">
            <span className="flex items-center text-[#00FF00]">
              <span className="mr-2 h-1.5 w-1.5 animate-pulse rounded-full bg-[#00FF00]" />
              {phase.stage} • {Math.round(progress)}%
            </span>
            <span className="ml-2 truncate text-zinc-300">@{handle}</span>
          </div>
          <div
            key={phaseIndex}
            className="animate-morphIn text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-4xl"
          >
            {phase.headline}
          </div>
          <div className="mt-2.5 text-sm text-zinc-400">{phase.next}</div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-6 font-['JetBrains_Mono'] text-[11px] tracking-[0.18em]">
          <span className="flex items-center text-white">
            <span className="mr-2 h-3 w-3 rounded-[3px] bg-[#00FF00]" />
            GITMYTH &apos;26
          </span>
          <span className="text-zinc-400">2026 EDITION</span>
        </div>
      </div>
    </div>
  )
}

export function App() {
  const searchInputRef = useRef<HTMLInputElement>(null)
  const spotlightRef = useRef<HTMLDivElement>(null)
  const toastTimerRef = useRef<number | null>(null)
  const logoTimerRef = useRef<number | null>(null)
  const logoClicksRef = useRef(0)
  const vsLoadInFlightRef = useRef<string | null>(null)
  const loadingCancelRef = useRef(false)
  const leaderboardRef = useRef<LeaderboardResponse | null>(null)

  const [usernameInput, setUsernameInput] = useState('')
  const [summoningUser, setSummoningUser] = useState('')
  const [hero, setHero] = useState<Hero | null>(null)
  const [storyOpen, setStoryOpen] = useState(false)
  const [loadingHero, setLoadingHero] = useState(false)
  const [heroError, setHeroError] = useState<string | null>(null)

  const [realmHero, setRealmHero] = useState<Hero | null>(null)
  const [realmFriend, setRealmFriend] = useState<Hero | null>(null)
  const [isRealmOpen, setIsRealmOpen] = useState(false)
  const realmRequestRef = useRef(0)
  const previewFetchRef = useRef<string | null>(null)
  const [realmPromptOpen, setRealmPromptOpen] = useState(false)
  const [realmUsernameInput, setRealmUsernameInput] = useState('')
  const [realmLoading, setRealmLoading] = useState(false)
  const [realmError, setRealmError] = useState<string | null>(null)

  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null)
  const [totalForgedCount, setTotalForgedCount] = useState(4)
  const [isVsPageOpen, setIsVsPageOpen] = useState(
    () =>
      typeof window !== 'undefined' && /^\/vs\//.test(window.location.pathname)
  )
  const [vsTarget, setVsTarget] = useState(() => {
    if (typeof window === 'undefined') return ''
    const match = window.location.pathname.match(/^\/vs\/([^/]+)/)
    return match?.[1] ? decodeURIComponent(match[1]) : ''
  })
  const [vsHero, setVsHero] = useState<Hero | null>(null)
  const [vsFriend, setVsFriend] = useState<Hero | null>(null)
  const [loadingFriend, setLoadingFriend] = useState(false)
  const [vsCompareError, setVsCompareError] = useState<string | null>(null)
  const [vsLoadError, setVsLoadError] = useState<string | null>(null)

  const [overdrive, setOverdrive] = useState(false)
  const [burstKey, setBurstKey] = useState(0)
  const [mythIndex, setMythIndex] = useState(0)
  const [howItWorksOpen, setHowItWorksOpen] = useState(() => {
    if (typeof window === 'undefined') return false
    return (
      window.location.pathname.startsWith('/how-it-works') ||
      new URLSearchParams(window.location.search).get('page') === 'how-it-works'
    )
  })
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [previewPreset, setPreviewPreset] = useState<string | null>(null)

  const showToast = useCallback((message: string) => {
    setToast({ id: Date.now(), message })
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const activateOverdrive = useCallback(() => {
    setOverdrive(true)
    setBurstKey((key) => key + 1)
    soundtrack.fanfare()
    showToast('Legendary Overdrive unlocked')
  }, [showToast])

  const fetchLeaderboard = useCallback(async (cacheBust = false) => {
    try {
      const res = await fetch(
        cacheBust ? `/api/leaderboard?t=${Date.now()}` : '/api/leaderboard'
      )
      if (res.ok) {
        const data = (await res.json()) as LeaderboardResponse
        const stored = readStoredLegends()
        const roster = mergeLegendLists(
          data.legends ?? data.developers ?? [],
          stored
        )
        setLeaderboard({
          ...data,
          developers: roster,
          legends: roster,
          totalCount: Math.max(data.totalCount ?? 0, roster.length),
        })
        const count = Math.max(data.totalCount ?? 0, roster.length, 4)
        setTotalForgedCount((previous) => Math.max(previous, count))
      }
    } catch {
      // Silently ignore leaderboard refresh errors.
    }
  }, [])

  const upsertLegend = useCallback((nextHero: Hero) => {
    const key = nextHero.username.toLowerCase()
    writeStoredLegends(mergeLegendLists([nextHero], readStoredLegends()))
    const currentRoster =
      leaderboardRef.current?.legends ??
      leaderboardRef.current?.developers ??
      []
    const alreadyListed = currentRoster.some(
      (dev) => dev.username.toLowerCase() === key
    )
    const roster = [
      nextHero,
      ...currentRoster.filter((dev) => dev.username.toLowerCase() !== key),
    ]
    setLeaderboard((previous) =>
      previous
        ? {
          ...previous,
          developers: roster,
          legends: roster,
          totalCount: Math.max(previous.totalCount ?? 0, roster.length),
        }
        : {
          developers: roster,
          legends: roster,
          totalCount: roster.length,
          recent_battles: [],
          stats: { total_heroes: roster.length, total_battles: 0 },
        }
    )
    setTotalForgedCount((previous) =>
      alreadyListed
        ? Math.max(previous, roster.length)
        : Math.max(previous + 1, roster.length)
    )
  }, [])

  const unwrapHero = useCallback(
    async (targetUsername: string, refresh = false) => {
      const clean = targetUsername.trim().replace(/^@/, '').toLowerCase()
      if (!clean) return

      const startedAt = Date.now()
      loadingCancelRef.current = false
      setLoadingHero(true)
      setHeroError(null)
      setUsernameInput(clean)
      setSummoningUser(clean)

      try {
        const res = await fetch(
          `/api/unwrap?u=${encodeURIComponent(clean)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: clean, refresh }),
          }
        )
        const data = (await res.json()) as { hero?: Hero; error?: string }

        if (!res.ok || !data.hero) {
          throw new Error(data.error || 'Failed to unwrap developer.')
        }
        if (data.hero.username.toLowerCase() !== clean) {
          throw new Error(
            `Summoning mismatch for @${clean}. Please try again.`
          )
        }

        const elapsed = Date.now() - startedAt
        if (elapsed < 600) {
          await new Promise((resolve) =>
            window.setTimeout(resolve, 600 - elapsed)
          )
        }
        if (loadingCancelRef.current) return

        setHero(data.hero)
        upsertLegend(data.hero)
        setStoryOpen(true)
        window.history.replaceState(null, '', `/hero/${clean}`)
        void fetchLeaderboard(true)
      } catch (err) {
        setHeroError(
          err instanceof Error ? err.message : 'Something went wrong.'
        )
      } finally {
        setLoadingHero(false)
      }
    },
    [fetchLeaderboard, upsertLegend]
  )

  const forgeHeroProfile = useCallback(
    async (
      targetUsername: string
    ): Promise<{ hero: Hero | null; status: number; error?: string }> => {
      const clean = targetUsername.trim().replace(/^@+/, '').toLowerCase()
      if (!clean) {
        return { hero: null, status: 400, error: 'Enter a GitHub username.' }
      }
      try {
        const res = await fetch(
          `/api/unwrap?u=${encodeURIComponent(clean)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: clean }),
          }
        )
        const data = (await res.json()) as { hero?: Hero; error?: string }
        if (res.ok && data.hero) {
          if (data.hero.username.toLowerCase() !== clean) {
            return {
              hero: null,
              status: 409,
              error: `Summoning mismatch for @${clean}. Please try again.`,
            }
          }
          return { hero: data.hero, status: 200 }
        }
        return { hero: null, status: res.status, error: data.error }
      } catch {
        return { hero: null, status: 0, error: 'Network error.' }
      }
    },
    []
  )

  const openVsChallenge = useCallback(
    async (targetUsername: string) => {
      const clean = targetUsername.trim().replace(/^@+/, '').toLowerCase()
      if (!clean) return
      setIsVsPageOpen(true)
      setVsTarget(clean)
      setVsLoadError(null)
      const knownHero = leaderboard?.developers?.find(
        (dev) => dev.username.toLowerCase() === clean
      )
      if (knownHero) {
        setVsHero(knownHero)
        window.history.replaceState(null, '', `/vs/${clean}`)
        return
      }
      const forged = await forgeHeroProfile(clean)
      if (forged.hero) {
        setVsHero(forged.hero)
        upsertLegend(forged.hero)
        window.history.replaceState(null, '', `/vs/${clean}`)
        void fetchLeaderboard()
      } else {
        setVsLoadError(
          forged.status === 404
            ? `Could not find GitHub user @${clean}. Check the handle and try again.`
            : forged.error || `Could not forge @${clean}. Try again in a moment.`
        )
      }
    },
    [leaderboard, forgeHeroProfile, fetchLeaderboard]
  )

  const handleCompareFriend = async (friendUsername: string) => {
    const clean = friendUsername.trim().replace(/^@+/, '').toLowerCase()
    if (!clean) return
    setLoadingFriend(true)
    setVsCompareError(null)
    const forged = await forgeHeroProfile(clean)
    if (forged.hero) {
      setVsFriend(forged.hero)
      upsertLegend(forged.hero)
      void fetchLeaderboard(true)
    } else if (forged.status === 404) {
      setVsCompareError(
        `Could not find GitHub user @${clean}. Check the handle and try again.`
      )
    } else {
      setVsCompareError(
        forged.error || `Could not forge @${clean}. Try again in a moment.`
      )
    }
    setLoadingFriend(false)
  }

  const closeVsPage = () => {
    setIsVsPageOpen(false)
    setVsHero(null)
    setVsFriend(null)
    setVsCompareError(null)
    setVsLoadError(null)
    window.history.replaceState(null, '', '/')
  }

  const dedupedLegends = useMemo(() => {
    const roster = leaderboard?.legends ?? leaderboard?.developers ?? []
    const byUser = new Map<string, Hero>()
    for (const item of roster) {
      const key = item.username.toLowerCase()
      const existing = byUser.get(key)
      if (!existing || Number(item.xp || 0) > Number(existing.xp || 0)) {
        byUser.set(key, {
          ...item,
          level: levelForXp(Number(item.xp || 0)),
        })
      }
    }
    return Array.from(byUser.values())
  }, [leaderboard])

  const sortedDevelopers = useMemo(
    () =>
      [...dedupedLegends].sort(
        (a, b) => Number(b.xp || 0) - Number(a.xp || 0)
      ),
    [dedupedLegends]
  )

  const featuredHero = sortedDevelopers[0] ?? hero ?? FALLBACK_HERO
  const topFiveLegends = sortedDevelopers.slice(0, 5)

  useEffect(() => {
    if (leaderboard === null) return
    const target = sortedDevelopers[0]
    if (!target || target.daily_contributions?.length) return
    const key = target.username.toLowerCase()
    if (previewFetchRef.current === key) return
    previewFetchRef.current = key
    void forgeHeroProfile(key).then((forged) => {
      if (forged.hero) {
        upsertLegend(forged.hero)
        void fetchLeaderboard(true)
      }
    })
  }, [
    leaderboard,
    sortedDevelopers,
    forgeHeroProfile,
    upsertLegend,
    fetchLeaderboard,
  ])

  const openRealm = (subject: Hero, friend: Hero | null = null) => {
    const token = realmRequestRef.current + 1
    realmRequestRef.current = token
    setRealmHero(subject)
    setRealmFriend(friend)
    setIsRealmOpen(true)

    const needsTerrain = (entry: Hero | null) =>
      Boolean(
        entry &&
        (!entry.daily_contributions?.length ||
          !entry.contribution_weeks?.length)
      )

    void (async () => {
      if (needsTerrain(subject)) {
        const forged = await forgeHeroProfile(subject.username)
        if (realmRequestRef.current !== token) return
        if (forged.hero) {
          setRealmHero(forged.hero)
          upsertLegend(forged.hero)
        }
      }
      if (needsTerrain(friend) && friend) {
        const forged = await forgeHeroProfile(friend.username)
        if (realmRequestRef.current !== token) return
        if (forged.hero) {
          setRealmFriend(forged.hero)
          upsertLegend(forged.hero)
        }
      }
    })()
  }

  const closeRealm = () => {
    realmRequestRef.current += 1
    setIsRealmOpen(false)
    setRealmFriend(null)
  }

  const openRealmPrompt = (handle?: string) => {
    setRealmUsernameInput(handle ?? hero?.username ?? usernameInput ?? '')
    setRealmError(null)
    setRealmPromptOpen(true)
  }

  const launchRealm = async () => {
    const clean = realmUsernameInput.trim().replace(/^@+/, '').toLowerCase()
    if (!clean || realmLoading) return
    setRealmLoading(true)
    setRealmError(null)

    const knownHero = dedupedLegends.find(
      (entry) => entry.username.toLowerCase() === clean
    )
    if (knownHero) {
      setRealmHero(knownHero)
      setRealmFriend(null)
      setIsRealmOpen(true)
      setRealmPromptOpen(false)
      setRealmLoading(false)
      return
    }

    const forged = await forgeHeroProfile(clean)
    if (forged.hero) {
      setRealmHero(forged.hero)
      setRealmFriend(null)
      setIsRealmOpen(true)
      setRealmPromptOpen(false)
      upsertLegend(forged.hero)
      void fetchLeaderboard()
    } else if (forged.status === 404) {
      setRealmError(
        `Could not find GitHub user @${clean}. Check the handle and try again.`
      )
    } else {
      setRealmError(
        forged.error || `Could not sculpt @${clean}. Try again in a moment.`
      )
    }
    setRealmLoading(false)
  }

  const handleSummon = (raw: string) => {
    const clean = raw.trim().replace(/^@/, '').toLowerCase()
    if (!clean) return
    const secret = SECRET_ALIASES[clean]
    if (secret) {
      showToast(secret.message)
      window.setTimeout(() => void unwrapHero(secret.handle), 650)
      return
    }
    void unwrapHero(clean)
  }

  const handleLogoClick = () => {
    logoClicksRef.current += 1
    if (logoTimerRef.current) window.clearTimeout(logoTimerRef.current)
    logoTimerRef.current = window.setTimeout(() => {
      logoClicksRef.current = 0
    }, 1400)
    if (logoClicksRef.current >= 5) {
      logoClicksRef.current = 0
      activateOverdrive()
    }
  }

  const openHowItWorks = () => {
    setHowItWorksOpen(true)
    window.history.pushState(null, '', '/how-it-works')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const closeHowItWorks = () => {
    setHowItWorksOpen(false)
    window.history.pushState(null, '', '/')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const tryFromHowItWorks = () => {
    setHowItWorksOpen(false)
    window.history.pushState(null, '', '/')
    window.setTimeout(() => {
      searchInputRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
      searchInputRef.current?.focus()
    }, 120)
  }

  const marqueeLegends = useMemo<MarqueeEntry[]>(
    () =>
      dedupedLegends.map((dev) => ({
        username: dev.username,
        avatar_url: dev.avatar_url,
        hero_class: dev.hero_class,
        level: dev.level,
        xp: dev.xp ?? 0,
        top_language: dev.top_language,
      })),
    [dedupedLegends]
  )

  const marqueeRowA = useMemo(() => {
    const base = marqueeLegends.filter((_, index) => index % 2 === 0)
    const source = base.length > 0 ? base : marqueeLegends
    if (source.length === 0) return []
    const filled: MarqueeEntry[] = []
    while (filled.length < 10) filled.push(...source)
    return [...filled, ...filled]
  }, [marqueeLegends])

  const marqueeRowB = useMemo(() => {
    const base = marqueeLegends.filter((_, index) => index % 2 === 1)
    const source = base.length > 0 ? base : [...marqueeLegends].reverse()
    if (source.length === 0) return []
    const filled: MarqueeEntry[] = []
    while (filled.length < 10) filled.push(...source)
    return [...filled, ...filled]
  }, [marqueeLegends])

  useEffect(() => {
    leaderboardRef.current = leaderboard
  }, [leaderboard])

  useEffect(() => {
    const onPopState = () => {
      const isHow =
        window.location.pathname.startsWith('/how-it-works') ||
        new URLSearchParams(window.location.search).get('page') ===
        'how-it-works'
      setHowItWorksOpen(isHow)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    const onSummon = (event: Event) => {
      const username = (
        event as CustomEvent<{ username?: string }>
      ).detail?.username
      if (!username) return
      setUsernameInput(username)
      void unwrapHero(username)
    }
    window.addEventListener('gitmyth:summon', onSummon)
    return () => window.removeEventListener('gitmyth:summon', onSummon)
  }, [unwrapHero])

  useEffect(() => {
    void fetchLeaderboard()
    const match = window.location.pathname.match(/^\/hero\/([^/]+)/)
    if (match && match[1]) {
      void unwrapHero(decodeURIComponent(match[1]))
    } else {
      const queryUser = new URLSearchParams(window.location.search).get('u')
      if (queryUser) void unwrapHero(queryUser)
    }
  }, [fetchLeaderboard, unwrapHero])

  useEffect(() => {
    const match = window.location.pathname.match(/^\/vs\/([^/]+)/)
    if (!match?.[1]) return
    const target = decodeURIComponent(match[1]).toLowerCase()
    if (vsHero || vsLoadError) return
    if (vsLoadInFlightRef.current === target) return
    vsLoadInFlightRef.current = target
    void openVsChallenge(target).finally(() => {
      if (vsLoadInFlightRef.current === target) vsLoadInFlightRef.current = null
    })
  }, [openVsChallenge, vsHero, vsLoadError])

  useEffect(() => {
    setVsFriend(null)
    setVsCompareError(null)
  }, [vsHero?.username])

  useEffect(() => {
    document.documentElement.dataset.overdrive = overdrive ? 'true' : 'false'
  }, [overdrive])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMythIndex((index) => (index + 1) % MYTH_LOOKS.length)
    }, 2500)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName
      if (event.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    let index = 0
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      const key =
        event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (key === KONAMI[index]) {
        index += 1
        if (index === KONAMI.length) {
          index = 0
          activateOverdrive()
        }
      } else {
        index = key === KONAMI[0] ? 1 : 0
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activateOverdrive])

  useEffect(() => {
    const element = spotlightRef.current
    if (!element) return
    let frame = 0
    const onPointerMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        element.style.setProperty('--mx', `${event.clientX}px`)
        element.style.setProperty('--my', `${event.clientY}px`)
      })
    }
    window.addEventListener('pointermove', onPointerMove)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const locked = storyOpen || isVsPageOpen || isRealmOpen
    if (!locked) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [storyOpen, isVsPageOpen, isRealmOpen])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      if (logoTimerRef.current) window.clearTimeout(logoTimerRef.current)
    },
    []
  )

  const heroNotFoundHandle =
    heroError?.match(/GitHub user "([^"]+)" was not found/i)?.[1] ?? null
  const heroErrorDisplay = heroNotFoundHandle
    ? `No GitHub legend exists at @${heroNotFoundHandle} — check the spelling and try again`
    : heroError

  if (howItWorksOpen) {
    return (
      <div className="relative min-h-screen overflow-x-hidden bg-[#070709] text-[#fafafa]">
        <StarfieldBg />
        <div className="relative z-10">
          <HowItWorksPage
            onBack={closeHowItWorks}
            onTryIt={tryFromHowItWorks}
          />
        </div>
        <div className="fixed bottom-4 right-4 z-30 font-mono text-[11px] text-zinc-400 opacity-60 transition-opacity hover:opacity-100">
          Powered by Netlify
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden text-[#fafafa]">
      <div ref={spotlightRef} className="spotlight-aura" aria-hidden="true" />

      {/* Floating header */}
      <header className="sticky top-3 z-40 px-3 sm:px-6">
        <div className="mx-auto flex max-w-[1680px] items-center justify-between px-3 py-2 sm:px-4">
          <button
            type="button"
            onClick={handleLogoClick}
            aria-label="GitMyth emblem"
            className="flex items-center rounded-full py-1 pl-1 pr-3 transition-opacity hover:opacity-90"
          >
            <GitMythLogo size={36} className="mr-2" />
            <span className="font-display text-sm font-bold tracking-tight sm:text-base">
              GitMyth
            </span>
          </button>

          <div className="flex items-center">
            <div className="flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5">
              <span className="mr-2 h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              <span className="font-mono text-[10px] font-bold uppercase text-zinc-200">
                {totalForgedCount}+ Legends Forged
              </span>
            </div>
          </div>
        </div>
      </header>

      <StarfieldBg />

      <main className="relative z-10 mx-auto w-full max-w-[1680px] px-4 pb-0 pt-10 sm:px-6 sm:pt-16 lg:px-10 2xl:px-16">
        {/* Hero stage */}
        <section className="relative mx-auto text-center">
          <div className="mb-5 inline-flex rotate-6 items-center rounded-full border border-[var(--accent)]/50 bg-[#0b0b0f] px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent)] shadow-[0_10px_40px_rgba(204,255,51,0.15)] md:absolute md:-top-2 md:right-0 md:mb-0">
            <Sparkles className="mr-1.5 h-3 w-3" />
            2026 Edition
          </div>

          <h1 className="mx-auto mt-4 font-display text-[clamp(1.8rem,7vw,6.2rem)] font-extrabold leading-[0.9] tracking-tight">
            <span className="mask-line">
              <span className="mask-reveal block font-['Space_Grotesk'] font-bold text-white">
                CODE IS
              </span>
            </span>
            <span className="mask-line" aria-hidden="true">
              <span className="mask-reveal delay-1 block">
                <span
                  key={mythIndex}
                  className={`animate-morphIn inline-block ${MYTH_LOOKS[mythIndex].className}`}
                  style={MYTH_LOOKS[mythIndex].style}
                >
                  MYTHOLOGY
                </span>
              </span>
            </span>
            <span className="sr-only">MYTHOLOGY.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-white sm:text-base">
            Enter any GitHub handle to turn a year of commits, streaks, and
            late-night pushes into an interactive 2026 story and collectible
            card.
          </p>

          {/* Command bar */}
          <form
            onSubmit={(event) => {
              event.preventDefault()
              handleSummon(usernameInput)
            }}
            className={`mx-auto mt-8 w-full max-w-2xl rounded-[2rem] border bg-white/[0.04] p-2 backdrop-blur-md transition-all duration-300 focus-within:scale-[1.01] sm:rounded-full ${
              heroError
                ? 'border-[#FF3B30]/60 focus-within:border-[#FF3B30]/60'
                : 'border-white/10 focus-within:border-[var(--accent)]'
            }`}
          >
            <div className="flex flex-col items-stretch rounded-[1.6rem] bg-black/25 p-1 sm:flex-row sm:items-center sm:rounded-full">
              <div className="flex flex-1 items-center px-3 py-2.5 sm:py-0">
                <span className="mr-1 font-mono text-sm font-bold text-zinc-300">
                  @
                </span>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={usernameInput}
                  onChange={(event) => {
                    setUsernameInput(event.target.value)
                    if (heroError) setHeroError(null)
                  }}
                  placeholder="github-username"
                  className="w-full min-w-0 bg-transparent font-mono text-sm text-white placeholder:text-zinc-300 focus:outline-none"
                />
              </div>
              <Magnetic className="mt-1 sm:mt-0 sm:ml-2">
                <button
                  type="submit"
                  disabled={loadingHero}
                  className="w-full rounded-full bg-[var(--accent)] px-5 py-3 font-mono text-[11px] font-bold uppercase tracking-wide text-[#09090b] transition-transform hover:scale-[1.02] disabled:opacity-50 sm:w-auto"
                >
                  {loadingHero ? 'Summoning…' : 'UNWRAP LEGEND'}
                </button>
              </Magnetic>
            </div>
          </form>

          {heroError && (
            <div className="mx-auto mt-3 flex max-w-md items-center justify-between rounded-lg border border-white/15 border-l-2 border-l-[#FF3B30] bg-[#0B0B0B]/95 px-4 py-2.5 text-left shadow-[0_12px_32px_rgba(0,0,0,0.65)] font-inter">
              <div className="flex min-w-0 items-start">
                <span className="mr-3 mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF3B30]" />
                <div className="min-w-0">
                  <span className="mb-0.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-[#FF5A52]">
                    {isRateLimitMessage(heroError)
                      ? 'LIVE-DATA PAUSE'
                      : 'HANDLE NOT FOUND'}
                  </span>
                  <p className="text-xs font-medium text-white/90">
                    {heroErrorDisplay}
                  </p>
                  {isRateLimitMessage(heroError) && <RateLimitWhy />}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHeroError(null)}
                aria-label="Dismiss notice"
                className="ml-3 shrink-0 rounded px-1.5 py-0.5 text-xs text-white/40 transition-colors hover:text-white"
              >
                ✕
              </button>
            </div>
          )}

          {/* Legend chips */}
          <div className="mt-6 flex flex-wrap items-center justify-center">
            {JUDGE_PRESETS.map((preset) => (
              <div key={preset.handle} className="relative mr-2 mb-2">
                {previewPreset === preset.handle && (
                  <div className="pointer-events-none absolute -top-16 left-1/2 z-30 -translate-x-1/2">
                    <div className="flex aspect-square h-14 w-14 min-h-[56px] min-w-[56px] shrink-0 animate-scalePop items-center justify-center overflow-hidden rounded-full border-2 border-[#00FF00]">
                      <img
                        src={`https://github.com/${preset.handle}.png`}
                        alt=""
                        draggable={false}
                        className="block h-full w-full rounded-full object-cover object-center"
                      />
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setPreviewPreset(preset.handle)}
                  onMouseLeave={() => setPreviewPreset(null)}
                  onFocus={() => setPreviewPreset(preset.handle)}
                  onBlur={() => setPreviewPreset(null)}
                  onClick={() => {
                    setHeroError(null)
                    handleSummon(preset.handle)
                  }}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 font-mono text-[11px] font-bold text-zinc-200 transition-colors hover:border-[var(--accent)] hover:text-white"
                >
                  @{preset.handle}
                </button>
              </div>
            ))}

            {overdrive && (
              <button
                type="button"
                onClick={() => {
                  setHeroError(null)
                  handleSummon('satoshi')
                }}
                className="mr-2 mb-2 rounded-full border border-[#ffd166] bg-[#ffd166]/10 px-4 py-2 font-mono text-[11px] font-bold text-[#ffd166] transition-colors hover:bg-[#ffd166] hover:text-[#09090b]"
              >
                ✨ Secret Boss: @satoshi
              </button>
            )}
          </div>
        </section>

        {/* Dual-row kinetic marquee */}
        <section className="relative mt-14 sm:mt-20" aria-label="Unwrapped heroes">
          <div className="marquee-mask overflow-hidden">
            <div className="marquee-track marquee-left mb-3 py-2">
              {marqueeRowA.length > 0
                ? marqueeRowA.map((entry, index) => (
                  <MarqueePill
                    key={`a-${entry.username}-${index}`}
                    entry={entry}
                    onOpen={handleSummon}
                  />
                ))
                : Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={`a-skeleton-${index}`}
                    className="mr-3 h-10 w-52 shrink-0 animate-pulse rounded-full bg-white/5"
                  />
                ))}
            </div>
            <div className="marquee-track marquee-right py-2">
              {marqueeRowB.length > 0
                ? marqueeRowB.map((entry, index) => (
                  <MarqueePill
                    key={`b-${entry.username}-${index}`}
                    entry={entry}
                    onOpen={handleSummon}
                  />
                ))
                : Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={`b-skeleton-${index}`}
                    className="mr-3 h-10 w-52 shrink-0 animate-pulse rounded-full bg-white/5"
                  />
                ))}
            </div>
          </div>
          <p className="mt-4 text-center text-xs uppercase tracking-[0.18em] text-zinc-400 sm:text-sm font-['JetBrains_Mono']">
            <span className="font-semibold text-[#00FF00]">{totalForgedCount}+</span>{' '}
            legends unwrapped across GitHub
          </p>
        </section>

        {/* Dual showcase */}
        <section
          id="arena"
          className="mt-16 scroll-mt-24 sm:mt-24"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--accent)]">
                The Gathering
              </div>
              <h2 className="mt-2 font-display text-3xl font-extrabold leading-none tracking-tight sm:text-5xl">
                CHOOSE YOUR <span className="text-stroke">LEGEND</span>
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Quest realm preview */}
            <div className="mb-6 lg:col-span-5 lg:mb-0 lg:pr-4">
              <div className="h-full rounded-3xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-md sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between">
                  <h3 className="flex items-center font-display text-lg font-extrabold sm:text-xl">
                    <Sparkles className="mr-2 h-4 w-4 text-[#00FF00]" />
                    2026 QUEST REALM
                  </h3>
                  <span className="mt-1 rounded-full border border-white/10 bg-black/20 px-2.5 py-1 font-mono text-[8px] font-bold uppercase text-zinc-300 sm:mt-0">
                    3D Constellation
                  </span>
                </div>
                <div className="h-[300px] w-full sm:h-[340px]">
                  <QuestRealm3D hero={featuredHero} compact />
                </div>
                <button
                  type="button"
                  onClick={() => openRealmPrompt()}
                  className="mt-4 inline-flex items-center rounded-full bg-[#00FF00] px-6 py-3 font-mono text-[10px] font-bold uppercase text-[#09090b] transition-transform hover:scale-[1.03]"
                >
                  Explore 3D Realm
                </button>
              </div>
            </div>

            {/* Hall of fame */}
            <div className="lg:col-span-7 lg:pl-4">
              <div className="h-full rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md sm:p-8">
                <div className="mb-5 flex flex-wrap items-end justify-between">
                  <h3 className="flex items-center font-display text-xl font-extrabold sm:text-2xl">
                    <Trophy className="mr-2 h-5 w-5 text-[var(--accent)]" />
                    2026 HALL OF FAME
                  </h3>
                  <span className="mt-2 font-mono text-[9px] uppercase tracking-wider text-zinc-300 sm:mt-0">
                    {totalForgedCount} Legends
                  </span>
                </div>

                {leaderboard === null ? (
                  <div className="overflow-hidden rounded-2xl border border-white/10">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <div
                        key={`hall-skeleton-${index}`}
                        className={`flex items-center justify-between px-3 py-3 ${index < 4 ? 'border-b border-white/10' : ''
                          }`}
                      >
                        <div className="flex min-w-0 items-center">
                          <div className="mr-3 h-7 w-7 shrink-0 animate-pulse rounded-full bg-white/10" />
                          <div className="mr-3 h-9 w-9 shrink-0 animate-pulse rounded-full bg-white/10" />
                          <div className="min-w-0">
                            <div className="h-3 w-28 animate-pulse rounded-full bg-white/10" />
                            <div className="mt-2 h-2 w-20 animate-pulse rounded-full bg-white/5" />
                          </div>
                        </div>
                        <div className="ml-3 h-3 w-14 shrink-0 animate-pulse rounded-full bg-white/10" />
                      </div>
                    ))}
                  </div>
                ) : topFiveLegends.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center font-mono text-[10px] uppercase tracking-wider text-zinc-300">
                    No legends unwrapped yet. Claim the first seat.
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-white/10">
                    {topFiveLegends.map((dev, index) => (
                      <div
                        key={dev.username}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSummon(dev.username)}
                        onKeyDown={(event) => {
                          if (event.target !== event.currentTarget) return
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            handleSummon(dev.username)
                          }
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between px-3 py-3 text-left transition-colors hover:bg-white/[0.04] ${index < topFiveLegends.length - 1
                          ? 'border-b border-white/10'
                          : ''
                          }`}
                      >
                        <div className="flex min-w-0 items-center">
                          <span
                            className={`mr-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${index < 3
                              ? 'bg-[#00FF00] text-[#09090b]'
                              : 'bg-white/10 text-zinc-300'
                              }`}
                          >
                            #{index + 1}
                          </span>
                          <img
                            src={dev.avatar_url}
                            alt=""
                            className="mr-3 h-9 w-9 shrink-0 rounded-full border border-white/15 object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center">
                              <span className="truncate font-display text-sm font-bold">
                                @{dev.username}
                              </span>
                              <a
                                href={`https://github.com/${dev.username}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(event) => event.stopPropagation()}
                                aria-label={`Open @${dev.username} on GitHub`}
                                className="ml-1.5 shrink-0 rounded-full px-1 text-zinc-300 transition-colors hover:text-[#00FF00]"
                              >
                                ↗
                              </a>
                            </div>
                            <div className="mt-1 truncate font-mono text-[9px] uppercase text-zinc-300">
                              {dev.hero_class}
                            </div>
                          </div>
                        </div>
                        <div className="ml-3 shrink-0 text-right">
                          <div className="font-mono text-[10px] font-bold text-[#00FF00]">
                            {dev.xp.toLocaleString()}
                          </div>
                          <div className="font-mono text-[8px] uppercase text-zinc-300">
                            XP
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <footer className="relative mt-16 w-full overflow-hidden pb-12 pt-14 sm:pb-14 sm:pt-20">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-[#00FF00]/60 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-[radial-gradient(ellipse_at_bottom,rgba(0,255,0,0.16),transparent_70%)]" />
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)',
              backgroundSize: '46px 46px',
              maskImage: 'linear-gradient(to top, black, transparent 80%)',
              WebkitMaskImage: 'linear-gradient(to top, black, transparent 80%)',
            }}
          />

          <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between px-4 pb-8 pt-6 sm:px-8">
            <div className="mb-3 flex items-center sm:mb-0">
              <GitMythLogo size={24} className="mr-2" />
              <span className="font-['JetBrains_Mono'] text-xs tracking-[0.2em] text-zinc-200">
                2026 GITHUB UNWRAPPED
              </span>
            </div>
            <button
              type="button"
              onClick={openHowItWorks}
              className="mb-3 cursor-pointer font-['JetBrains_Mono'] text-xs uppercase tracking-widest text-zinc-400 underline decoration-zinc-700 underline-offset-4 transition hover:text-[#00FF00] hover:decoration-[#00FF00] sm:mb-0"
            >
              How GitMyth Works
            </button>
            <div className="font-['JetBrains_Mono'] text-xs tracking-[0.2em] text-[#00FF00]">
              CODE IS MYTHOLOGY
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-6xl select-none px-4 sm:px-8">
            <svg
              viewBox="0 0 1120 260"
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label="GitMyth"
            >
              <defs>
                <linearGradient
                  id="gmFooterGrad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#00FF00" />
                  <stop offset="50%" stopColor="#7CFF9B" />
                  <stop offset="100%" stopColor="#00C853" />
                </linearGradient>
                <filter
                  id="gmFooterGlow"
                  x="-20%"
                  y="-40%"
                  width="140%"
                  height="200%"
                >
                  <feDropShadow
                    dx="0"
                    dy="8"
                    stdDeviation="18"
                    floodColor="#00FF00"
                    floodOpacity="0.35"
                  />
                </filter>
              </defs>
              <text
                x="50%"
                y="198"
                textAnchor="middle"
                fill="url(#gmFooterGrad)"
                fontFamily="'Space Grotesk', sans-serif"
                fontWeight="800"
                fontSize="240"
                letterSpacing="-6"
                filter="url(#gmFooterGlow)"
              >
                GitMyth
              </text>
            </svg>
          </div>
        </footer>
      </main>

      {/* Netlify watermark */}
      <div className="fixed bottom-4 right-4 z-30 font-mono text-[11px] text-white opacity-60 transition-opacity hover:opacity-100">
        Powered by Netlify
      </div>

      {toast && (
        <div
          key={toast.id}
          className="animate-slideDown fixed left-1/2 top-20 z-[60] -translate-x-1/2 rounded-full bg-[var(--accent)] px-5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wide text-[#09090b] shadow-2xl"
        >
          {toast.message}
        </div>
      )}

      {burstKey > 0 && <OverdriveBurst key={burstKey} />}

      {loadingHero && (
        <StoryLoadingCard
          handle={summoningUser || 'legend'}
          onClose={() => {
            loadingCancelRef.current = true
            setLoadingHero(false)
          }}
        />
      )}

      {storyOpen && hero && (
        <StoryDeckModal
          hero={hero}
          onClose={() => setStoryOpen(false)}
          onBattleHero={(username) => {
            setStoryOpen(false)
            setVsHero(hero)
            setVsTarget(username)
            setVsFriend(null)
            setVsCompareError(null)
            setIsVsPageOpen(true)
            window.history.replaceState(null, '', `/vs/${username}`)
          }}
        />
      )}

      {isVsPageOpen && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#070709]">
          {vsHero ? (
            <VsChallengeView
              hero={vsHero}
              onCompare={(friend) => void handleCompareFriend(friend)}
              onBackHome={closeVsPage}
              friend={vsFriend}
              loadingFriend={loadingFriend}
              compareError={vsCompareError}
              compareErrorHelp={
                isRateLimitMessage(vsCompareError) ? <RateLimitWhy /> : null
              }
              onCompareIn3D={() => {
                if (vsHero && vsFriend) openRealm(vsHero, vsFriend)
              }}
              onCompareAnother={() => {
                setVsFriend(null)
                setVsCompareError(null)
              }}
            />
          ) : (
            <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center text-white">
              {!vsLoadError && (
                <div className="mb-5 h-12 w-12 animate-spin rounded-full border-2 border-white/15 border-t-[#00FF00]" />
              )}
              <div className="font-display text-2xl font-extrabold">
                Summoning @{vsTarget || 'legend'}…
              </div>
              {vsLoadError && (
                <>
                  <div className="mt-3 font-mono text-[10px] uppercase tracking-wider text-red-300">
                    {vsLoadError}
                  </div>
                  <button
                    type="button"
                    onClick={closeVsPage}
                    className="mt-6 rounded-full border border-white/20 px-5 py-2.5 font-mono text-[10px] font-bold uppercase text-white hover:border-white"
                  >
                    ← Back
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {realmPromptOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#070709]/80 px-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Enter your GitHub username"
        >
          <div className="animate-scalePop w-full max-w-md rounded-3xl border border-white/15 bg-[#0b0b10]/95 p-5 text-white shadow-[0_24px_90px_rgba(0,0,0,0.8)] sm:p-7">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="font-display text-2xl font-extrabold leading-none">
                  Enter Your GitHub Username
                </h2>
                <p className="mt-2 font-mono text-[10px] leading-relaxed text-zinc-300">
                  We&apos;ll sculpt your real 2026 contribution graph into an
                  interactive 3D landscape.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRealmPromptOpen(false)}
                aria-label="Close 3D realm prompt"
                className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 text-zinc-200 hover:border-[#ff3898] hover:text-white"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault()
                void launchRealm()
              }}
            >
              <div className="flex items-center rounded-2xl border border-white/15 bg-white/[0.04] px-3 py-2.5">
                <span className="mr-1 font-mono text-sm font-bold text-zinc-300">
                  @
                </span>
                <input
                  autoFocus
                  value={realmUsernameInput}
                  onChange={(event) => setRealmUsernameInput(event.target.value)}
                  placeholder="github-username"
                  className="w-full bg-transparent font-mono text-sm text-white placeholder:text-zinc-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={realmLoading || !realmUsernameInput.trim()}
                className="mt-3 w-full rounded-full bg-[#00FF00] px-5 py-3 font-mono text-[10px] font-bold uppercase text-[#09090b] hover:bg-[#66ff66] disabled:pointer-events-none disabled:opacity-50"
              >
                {realmLoading
                  ? `Sculpting @${realmUsernameInput.trim().replace(/^@+/, '').toLowerCase()}'s 2026 realm…`
                  : 'Launch 3D Realm'}
              </button>
            </form>

            {realmError && (
              <div className="mt-3 rounded-2xl border border-red-500/40 bg-red-950/40 p-3 font-mono text-[10px] font-bold text-red-300">
                {realmError}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center">
              <span className="mr-2 mb-2 font-mono text-[8px] uppercase tracking-wider text-zinc-300">
                Quick picks
              </span>
              {['torvalds', 'biilmann', 'gaearon', 'wadewegner'].map(
                (handle) => (
                  <button
                    key={handle}
                    type="button"
                    onClick={() => setRealmUsernameInput(handle)}
                    className="mr-2 mb-2 rounded-full border border-white/15 px-3 py-1.5 font-mono text-[9px] font-bold text-zinc-200 hover:border-[#00FF00] hover:text-white"
                  >
                    @{handle}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}


      {isRealmOpen && realmHero && (
        <div className="fixed inset-0 z-50 overscroll-none bg-[#070709]">
          <QuestRealm3D
            hero={realmHero}
            friendHero={realmFriend}
            fullScreen
            onClose={closeRealm}
          />
        </div>
      )}
    </div>
  )
}

export default App
