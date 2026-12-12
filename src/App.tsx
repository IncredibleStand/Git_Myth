import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react'
import { RefreshCw, Sparkles, Swords, Trophy } from 'lucide-react'
import { BattleStage } from './components/BattleStage'
import { HeroAvatarSvg, type AvatarHero } from './components/HeroAvatarSvg'
import { StoryDeckModal } from './components/StoryDeckModal'
import { SummoningRitual } from './components/SummoningRitual'
import { VsChallengeView } from './components/VsChallengeView'
import { soundtrack } from './utils/soundtrack'
import type { BattleResponse, Hero, LeaderboardResponse } from './types'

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

function presetAvatar(preset: Preset): AvatarHero {
  return {
    username: preset.handle,
    avatar_url: `https://github.com/${preset.handle}.png`,
    top_language: preset.language,
    hero_class: preset.heroClass,
    signature_weapon: preset.weapon,
    attack: 82,
    level: preset.level,
  }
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
      <span className="font-mono text-[9px] uppercase text-white/45">
        {entry.hero_class}
      </span>
      <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[9px] text-white/70">
        LVL {entry.level}
      </span>
      <span className="ml-2 font-mono text-[9px] font-bold text-[var(--accent)]">
        {entry.xp.toLocaleString()} XP
      </span>
    </button>
  )
}

function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="12" fill="#00FF00" />
      <g transform="translate(48,0) scale(-1,1)" fill="#050505">
        <path d="M14.5 16.5 L17.5 8.5 L23 14.5 Z" />
        <path d="M33.5 16.5 L30.5 8.5 L25 14.5 Z" />
        <path d="M24 12.5 C17.1 12.5 11.5 18.1 11.5 25 C11.5 31.9 17.1 37.5 24 37.5 C30.9 37.5 36.5 31.9 36.5 25 C36.5 18.1 30.9 12.5 24 12.5 Z" />
        <rect x="15.5" y="21.5" width="17" height="5.5" rx="2.75" fill="#00FF00" />
        <circle cx="19.5" cy="24.2" r="1.4" fill="#050505" />
        <circle cx="28.5" cy="24.2" r="1.4" fill="#050505" />
        <path d="M9 37 C9 33.5 12.5 31 17 31 L31 31 C35.5 31 39 33.5 39 37 L39 43 L9 43 Z" />
        <path d="M35.5 31 C41 30 43.5 25.5 41.5 21 C40.5 18.8 37.3 19.7 38.3 22 C39.2 24 37.4 26.3 34 27.2 Z" />
        <path
          d="M20 35 L24 39 L28 35"
          stroke="#00FF00"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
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

export function App() {
  const searchInputRef = useRef<HTMLInputElement>(null)
  const spotlightRef = useRef<HTMLDivElement>(null)
  const toastTimerRef = useRef<number | null>(null)
  const logoTimerRef = useRef<number | null>(null)
  const logoClicksRef = useRef(0)
  const duelRequestRef = useRef(0)
  const vsRouteHandledRef = useRef(false)

  const [usernameInput, setUsernameInput] = useState('')
  const [summoningUser, setSummoningUser] = useState('')
  const [hero, setHero] = useState<Hero | null>(null)
  const [storyOpen, setStoryOpen] = useState(false)
  const [loadingHero, setLoadingHero] = useState(false)
  const [heroError, setHeroError] = useState<string | null>(null)

  const [challengerInput, setChallengerInput] = useState('biilmann')
  const [opponentInput, setOpponentInput] = useState('wadewegner')
  const [battleResult, setBattleResult] = useState<BattleResponse | null>(null)
  const [loadingBattle, setLoadingBattle] = useState(false)
  const [battleError, setBattleError] = useState<string | null>(null)
  const [battleStageOpen, setBattleStageOpen] = useState(false)

  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null)
  const [vsHero, setVsHero] = useState<Hero | null>(null)
  const [vsFriend, setVsFriend] = useState<Hero | null>(null)
  const [loadingFriend, setLoadingFriend] = useState(false)
  const [vsCompareError, setVsCompareError] = useState<string | null>(null)

  const [overdrive, setOverdrive] = useState(false)
  const [burstKey, setBurstKey] = useState(0)
  const [mythIndex, setMythIndex] = useState(0)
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

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch('/api/leaderboard')
      if (res.ok) {
        const data = (await res.json()) as LeaderboardResponse
        setLeaderboard(data)
      }
    } catch {
      // Silently ignore leaderboard refresh errors.
    }
  }, [])

  const unwrapHero = useCallback(
    async (targetUsername: string, refresh = false) => {
      const clean = targetUsername.trim().replace(/^@/, '').toLowerCase()
      if (!clean) return

      setLoadingHero(true)
      setHeroError(null)
      setUsernameInput(clean)
      setSummoningUser(clean)

      try {
        const res = await fetch('/api/unwrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: clean, refresh }),
        })
        const data = (await res.json()) as { hero?: Hero; error?: string }

        if (!res.ok || !data.hero) {
          throw new Error(data.error || 'Failed to unwrap developer.')
        }

        setHero(data.hero)
        setStoryOpen(true)
        window.history.replaceState(null, '', `/hero/${clean}`)
        void fetchLeaderboard()
      } catch (err) {
        setHeroError(
          err instanceof Error ? err.message : 'Something went wrong.'
        )
      } finally {
        setLoadingHero(false)
      }
    },
    [fetchLeaderboard]
  )

  const fetchHeroProfile = useCallback(
    async (targetUsername: string): Promise<Hero | null> => {
      const clean = targetUsername.trim().replace(/^@/, '').toLowerCase()
      if (!clean) return null
      const knownHero = leaderboard?.developers?.find(
        (dev) => dev.username.toLowerCase() === clean
      )
      if (knownHero) return knownHero

      try {
        const res = await fetch('/api/unwrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: clean }),
        })
        const data = (await res.json()) as { hero?: Hero; error?: string }
        return res.ok && data.hero ? data.hero : null
      } catch {
        return null
      }
    },
    [leaderboard]
  )

  const openVsChallenge = useCallback(
    async (targetUsername: string) => {
      const clean = targetUsername.trim().replace(/^@/, '').toLowerCase()
      if (!clean) return
      const profile = await fetchHeroProfile(clean)
      if (profile) {
        setVsHero(profile)
        window.history.replaceState(null, '', `/vs/${clean}`)
      } else {
        showToast('Could not summon that legend.')
      }
    },
    [fetchHeroProfile, showToast]
  )

  const handleCompareFriend = async (friendUsername: string) => {
    setLoadingFriend(true)
    setVsCompareError(null)
    const profile = await fetchHeroProfile(friendUsername)
    if (profile) {
      setVsFriend(profile)
    } else {
      setVsCompareError('Could not find that GitHub legend. Try another username.')
    }
    setLoadingFriend(false)
  }

  const handleSettleDuel = () => {
    if (!vsHero || !vsFriend) return
    const challenger = vsHero.username
    const opponent = vsFriend.username
    setVsHero(null)
    setVsFriend(null)
    window.history.replaceState(null, '', '/')
    void startDuel(challenger, opponent)
  }

  const runBattle = async (
    challenger: string,
    opponent: string
  ): Promise<BattleResponse | null> => {
    const c = challenger.trim().replace(/^@/, '').toLowerCase()
    const o = opponent.trim().replace(/^@/, '').toLowerCase()
    if (!c || !o) return null

    setChallengerInput(c)
    setOpponentInput(o)
    setLoadingBattle(true)
    setBattleError(null)

    try {
      const res = await fetch('/api/battle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challenger: c, opponent: o }),
      })
      const data = (await res.json()) as BattleResponse & { error?: string }
      if (!res.ok || !data.battle) {
        throw new Error(data.error || 'Battle failed.')
      }
      setBattleResult(data)
      void fetchLeaderboard()
      return data
    } catch (err) {
      setBattleError(err instanceof Error ? err.message : 'Battle failed.')
      return null
    } finally {
      setLoadingBattle(false)
    }
  }

  const startDuel = async (challenger: string, opponent: string) => {
    const requestId = duelRequestRef.current + 1
    duelRequestRef.current = requestId
    const data = await runBattle(challenger, opponent)
    if (data && requestId === duelRequestRef.current) setBattleStageOpen(true)
  }

  const closeBattleStage = () => {
    duelRequestRef.current += 1
    setBattleStageOpen(false)
  }

  const sortedDevelopers = useMemo(
    () => [...(leaderboard?.developers ?? [])].sort((a, b) => b.xp - a.xp),
    [leaderboard]
  )

  const handleRematch = () => {
    if (!battleResult) return
    const challenger = battleResult.opponent.username
    const opponent = battleResult.challenger.username
    setChallengerInput(challenger)
    setOpponentInput(opponent)
    void startDuel(challenger, opponent)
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

  const marqueeEntries = useMemo<MarqueeEntry[]>(() => {
    const fromBoard = sortedDevelopers.map((dev) => ({
      username: dev.username,
      avatar_url: dev.avatar_url,
      hero_class: dev.hero_class,
      level: dev.level,
      xp: dev.xp,
      top_language: dev.top_language,
    }))
    const fromPresets = JUDGE_PRESETS.map((preset) => ({
      username: preset.handle,
      avatar_url: `https://github.com/${preset.handle}.png`,
      hero_class: preset.heroClass,
      level: preset.level,
      xp: preset.xp,
      top_language: preset.language,
    }))
    const seen = new Set<string>()
    const merged = [...fromBoard, ...fromPresets].filter((entry) => {
      if (seen.has(entry.username)) return false
      seen.add(entry.username)
      return true
    })
    return merged.length > 0 ? merged : fromPresets
  }, [sortedDevelopers])

  const marqueeRowA = useMemo(
    () => [...marqueeEntries, ...marqueeEntries],
    [marqueeEntries]
  )
  const marqueeRowB = useMemo(() => {
    const reversed = [...marqueeEntries].reverse()
    return [...reversed, ...reversed]
  }, [marqueeEntries])

  useEffect(() => {
    void fetchLeaderboard()
    const match = window.location.pathname.match(/^\/hero\/([^/]+)/)
    if (match && match[1]) {
      void unwrapHero(decodeURIComponent(match[1]))
    }
  }, [fetchLeaderboard, unwrapHero])

  useEffect(() => {
    if (vsRouteHandledRef.current) return
    const match = window.location.pathname.match(/^\/vs\/([^/]+)/)
    if (match && match[1]) {
      vsRouteHandledRef.current = true
      void openVsChallenge(decodeURIComponent(match[1]))
    }
  }, [openVsChallenge])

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
    const locked = storyOpen || battleStageOpen || vsHero !== null
    if (!locked) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [storyOpen, battleStageOpen, vsHero])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      if (logoTimerRef.current) window.clearTimeout(logoTimerRef.current)
    },
    []
  )

  const totalHeroes = leaderboard?.stats?.total_heroes ?? 0
  const recentBattles = leaderboard?.recent_battles ?? []
  const totalBattles = leaderboard?.stats?.total_battles ?? 0
  const latestBattle = recentBattles[0]

  return (
    <div className="relative min-h-screen overflow-x-hidden text-[#fafafa]">
      <div ref={spotlightRef} className="spotlight-aura" aria-hidden="true" />

      {/* Floating header */}
      <header className="sticky top-3 z-40 px-3 sm:px-6">
        <div className="mx-auto flex max-w-[1680px] items-center justify-between rounded-full border border-white/10 bg-[#0b0b0f]/80 px-3 py-2 backdrop-blur-xl sm:px-4">
          <button
            type="button"
            onClick={handleLogoClick}
            aria-label="CommitQuest emblem"
            className="flex items-center rounded-full py-1 pl-1 pr-3 transition-opacity hover:opacity-90"
          >
            <BrandMark className="mr-2 h-9 w-9" />
            <span className="font-display text-sm font-bold tracking-tight sm:text-base">
              CommitQuest
            </span>
          </button>

          <div className="flex items-center">
            <div className="flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5">
              <span className="mr-2 h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              <span className="font-mono text-[10px] font-bold uppercase text-white/70">
                {totalHeroes} Legends Forged
              </span>
            </div>
          </div>
        </div>
      </header>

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
            Type a GitHub username. We replay your 2026 as a story: commits,
            streaks, stars, languages. Then you get a card to share.
          </p>

          {/* Command bar */}
          <form
            onSubmit={(event) => {
              event.preventDefault()
              handleSummon(usernameInput)
            }}
            className="mx-auto mt-8 w-full max-w-2xl rounded-[2rem] border border-white/10 bg-white/[0.04] p-2 backdrop-blur-md transition-all duration-300 focus-within:scale-[1.01] focus-within:border-[var(--accent)] sm:rounded-full"
          >
            <div className="flex flex-col items-stretch rounded-[1.6rem] bg-black/25 p-1 sm:flex-row sm:items-center sm:rounded-full">
              <div className="flex flex-1 items-center px-3 py-2.5 sm:py-0">
                <span className="mr-1 font-mono text-sm font-bold text-white/35">
                  @
                </span>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={usernameInput}
                  onChange={(event) => setUsernameInput(event.target.value)}
                  placeholder="github-username"
                  className="w-full min-w-0 bg-transparent font-mono text-sm text-white placeholder:text-white/30 focus:outline-none"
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

          {/* Legend chips */}
          <div className="mt-6 flex flex-wrap items-center justify-center">
            {JUDGE_PRESETS.map((preset) => (
              <div key={preset.handle} className="relative mr-2 mb-2">
                {previewPreset === preset.handle && (
                  <div className="pointer-events-none absolute -top-20 left-1/2 z-30 -translate-x-1/2 animate-scalePop">
                    <HeroAvatarSvg
                      hero={presetAvatar(preset)}
                      variant="crest"
                      className="w-16 drop-shadow-[0_8px_20px_rgba(204,255,51,0.35)]"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setPreviewPreset(preset.handle)}
                  onMouseLeave={() => setPreviewPreset(null)}
                  onFocus={() => setPreviewPreset(preset.handle)}
                  onBlur={() => setPreviewPreset(null)}
                  onClick={() => handleSummon(preset.handle)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 font-mono text-[11px] font-bold text-white/70 transition-colors hover:border-[var(--accent)] hover:text-white"
                >
                  @{preset.handle}
                </button>
              </div>
            ))}

            {overdrive && (
              <button
                type="button"
                onClick={() => handleSummon('satoshi')}
                className="mr-2 mb-2 rounded-full border border-[#ffd166] bg-[#ffd166]/10 px-4 py-2 font-mono text-[11px] font-bold text-[#ffd166] transition-colors hover:bg-[#ffd166] hover:text-[#09090b]"
              >
                ✨ Secret Boss: @satoshi
              </button>
            )}
          </div>

          {heroError && (
            <div className="mx-auto mt-4 max-w-xl rounded-2xl border border-red-500/40 bg-red-950/40 p-3.5 font-mono text-xs font-bold text-red-300">
              {heroError}
            </div>
          )}

          {loadingHero && (
            <div className="mx-auto mt-8 max-w-2xl text-left">
              <SummoningRitual username={summoningUser} />
            </div>
          )}
        </section>

        {/* Dual-row kinetic marquee */}
        <section className="relative mt-14 sm:mt-20" aria-label="Unwrapped heroes">
          <div className="marquee-mask overflow-hidden">
            <div className="marquee-track marquee-left mb-3">
              {marqueeRowA.map((entry, index) => (
                <MarqueePill
                  key={`a-${entry.username}-${index}`}
                  entry={entry}
                  onOpen={handleSummon}
                />
              ))}
            </div>
            <div className="marquee-track marquee-right">
              {marqueeRowB.map((entry, index) => (
                <MarqueePill
                  key={`b-${entry.username}-${index}`}
                  entry={entry}
                  onOpen={handleSummon}
                />
              ))}
            </div>
          </div>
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
                CHOOSE YOUR <span className="text-stroke">LEGEND.</span>
              </h2>
            </div>
            <div className="mt-3 font-mono text-[10px] uppercase text-white/40 sm:mt-0">
              Two paths • One arena
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Arena duel launcher */}
            <div className="mb-6 lg:col-span-5 lg:mb-0 lg:pr-4">
              <div className="h-full rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md sm:p-8">
                <div className="mb-5 flex flex-wrap items-center justify-between">
                  <h3 className="flex items-center font-display text-xl font-extrabold sm:text-2xl">
                    <Swords className="mr-2 h-5 w-5 text-[var(--accent)]" />
                    ARENA DUEL
                  </h3>
                  <span className="mt-2 rounded-full border border-white/10 bg-black/20 px-2.5 py-1 font-mono text-[8px] font-bold uppercase text-white/45 sm:mt-0">
                    {totalBattles} Duels
                  </span>
                </div>

                <p className="mb-5 max-w-sm text-sm leading-relaxed text-white/45">
                  Name two legends. The arena handles the rest.
                </p>

                <form
                  onSubmit={(event) => {
                    event.preventDefault()
                    void startDuel(challengerInput, opponentInput)
                  }}
                >
                  <label className="mb-3 block">
                    <span className="mb-1 block font-mono text-[9px] uppercase tracking-wider text-white/40">
                      Challenger
                    </span>
                    <input
                      type="text"
                      value={challengerInput}
                      onChange={(event) =>
                        setChallengerInput(event.target.value)
                      }
                      placeholder="biilmann"
                      className="w-full rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-white/25 focus:border-[var(--accent)] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-mono text-[9px] uppercase tracking-wider text-white/40">
                      Opponent
                    </span>
                    <input
                      type="text"
                      value={opponentInput}
                      onChange={(event) => setOpponentInput(event.target.value)}
                      placeholder="wadewegner"
                      className="w-full rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-white/25 focus:border-[var(--accent)] focus:outline-none"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setChallengerInput('biilmann')
                      setOpponentInput('wadewegner')
                    }}
                    className="mt-3 inline-flex font-mono text-[9px] font-bold uppercase text-white/40 underline decoration-dotted underline-offset-4 transition-colors hover:text-[var(--accent)]"
                  >
                    Load @biilmann vs @wadewegner
                  </button>

                  <div className="mt-5">
                    <button
                      type="submit"
                      disabled={loadingBattle}
                      className="inline-flex items-center px-8 py-3.5 rounded-full bg-[#00FF00] text-black font-bold uppercase tracking-wide transition-transform hover:scale-[1.02] disabled:opacity-50"
                    >
                      {loadingBattle ? (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Summoning…
                        </>
                      ) : (
                        <>
                          <Swords className="mr-2 h-4 w-4" />
                          ENTER DUEL
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {battleError && (
                  <div className="mt-4 rounded-2xl border border-red-500/40 bg-red-950/40 p-3 font-mono text-xs font-bold text-red-300">
                    {battleError}
                  </div>
                )}

                {latestBattle && (
                  <div className="mt-6 border-t border-white/10 pt-4">
                    <div className="font-mono text-[8px] uppercase tracking-wider text-white/30">
                      Latest duel
                    </div>
                    <div className="mt-1 truncate font-mono text-[10px] text-white/55">
                      <strong className="text-white">
                        @{latestBattle.winner}
                      </strong>{' '}
                      defeated @
                      {latestBattle.winner === latestBattle.challenger
                        ? latestBattle.opponent
                        : latestBattle.challenger}
                    </div>
                  </div>
                )}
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
                  <span className="mt-2 font-mono text-[9px] uppercase tracking-wider text-white/35 sm:mt-0">
                    {totalHeroes} Legends
                  </span>
                </div>

                {sortedDevelopers.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center font-mono text-[10px] uppercase tracking-wider text-white/35">
                    No legends unwrapped yet. Claim the first seat.
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-white/10">
                    {sortedDevelopers.map((dev, index) => (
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
                        className={`flex w-full cursor-pointer items-center justify-between px-3 py-3 text-left transition-colors hover:bg-white/[0.04] ${index < sortedDevelopers.length - 1
                            ? 'border-b border-white/10'
                            : ''
                          }`}
                      >
                        <div className="flex min-w-0 items-center">
                          <span
                            className={`mr-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${index < 3
                                ? 'bg-[#00FF00] text-[#09090b]'
                                : 'bg-white/10 text-white/50'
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
                                className="ml-1.5 shrink-0 rounded-full px-1 text-white/35 transition-colors hover:text-[#00FF00]"
                              >
                                ↗
                              </a>
                            </div>
                            <div className="mt-1 truncate font-mono text-[9px] uppercase text-white/40">
                              {dev.hero_class}
                            </div>
                          </div>
                        </div>
                        <div className="ml-3 shrink-0 text-right">
                          <div className="font-mono text-[10px] font-bold text-[#00FF00]">
                            {dev.xp.toLocaleString()}
                          </div>
                          <div className="font-mono text-[8px] uppercase text-white/30">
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

        <footer className="mt-20">
          <div className="flex flex-wrap items-center justify-between border-t border-white/10 py-4">
            <span className="font-mono text-[9px] uppercase tracking-[0.25em] text-white/35">
              © 2026 CommitQuest
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.25em] text-white/35">
              Built with Netlify
            </span>
          </div>
          <div className="-mx-4 w-full overflow-hidden select-none sm:-mx-6 lg:-mx-10 2xl:-mx-16">
            <div className="bg-gradient-to-r from-[#00FF00] via-[#66ff66] to-[#00cc44] bg-clip-text text-center font-display text-[clamp(2.8rem,12.8vw,13rem)] font-extrabold leading-[0.82] tracking-tight text-transparent">
              CommitQuest
            </div>
          </div>
        </footer>
      </main>

      {/* Netlify watermark */}
      <div className="fixed bottom-4 right-4 z-30 font-mono text-[11px] text-zinc-400 opacity-60 transition-opacity hover:opacity-100">
        Built with Netlify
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

      {storyOpen && hero && (
        <StoryDeckModal
          hero={hero}
          onClose={() => setStoryOpen(false)}
          onBattleHero={(username) => {
            setStoryOpen(false)
            setVsHero(hero)
            window.history.replaceState(null, '', `/vs/${username}`)
          }}
        />
      )}

      {vsHero && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#070709]">
          <VsChallengeView
            hero={vsHero}
            loadingBattle={loadingBattle}
            onCompare={(friend) => void handleCompareFriend(friend)}
            onBackHome={() => {
              setVsHero(null)
              setVsFriend(null)
              window.history.replaceState(null, '', '/')
            }}
            friend={vsFriend}
            loadingFriend={loadingFriend}
            compareError={vsCompareError}
            onSettle={handleSettleDuel}
          />
        </div>
      )}

      {battleStageOpen && battleResult && (
        <BattleStage
          result={battleResult}
          onExit={closeBattleStage}
          onRematch={handleRematch}
        />
      )}
    </div>
  )
}

export default App
