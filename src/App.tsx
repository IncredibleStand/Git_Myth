import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react'
import { Crown, RefreshCw, Sparkles, Swords, Trophy } from 'lucide-react'
import { BattleStage } from './components/BattleStage'
import { HeroAvatarSvg, type AvatarHero } from './components/HeroAvatarSvg'
import { StoryDeckModal } from './components/StoryDeckModal'
import { SummoningRitual } from './components/SummoningRitual'
import { VsChallengeView } from './components/VsChallengeView'
import { soundtrack } from './utils/soundtrack'
import type { BattleResponse, Hero, LeaderboardResponse } from './types'

type LeaderboardSort = 'xp' | 'attack' | 'commits'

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

const SORT_TABS: { id: LeaderboardSort; label: string }[] = [
  { id: 'xp', label: 'Top XP' },
  { id: 'attack', label: 'Highest Attack' },
  { id: 'commits', label: 'Most 2026 Commits' },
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
  const arenaRef = useRef<HTMLDivElement>(null)
  const spotlightRef = useRef<HTMLDivElement>(null)
  const toastTimerRef = useRef<number | null>(null)
  const logoTimerRef = useRef<number | null>(null)
  const logoClicksRef = useRef(0)
  const duelRequestRef = useRef(0)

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
  const [leaderboardSort, setLeaderboardSort] = useState<LeaderboardSort>('xp')

  const [overdrive, setOverdrive] = useState(false)
  const [burstKey, setBurstKey] = useState(0)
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

  const sortedDevelopers = useMemo(() => {
    if (!leaderboard?.developers) return []
    const list = [...leaderboard.developers]
    if (leaderboardSort === 'attack') {
      return list.sort((a, b) => b.attack - a.attack)
    }
    if (leaderboardSort === 'commits') {
      return list.sort((a, b) => b.commits_2026 - a.commits_2026)
    }
    return list.sort((a, b) => b.xp - a.xp)
  }, [leaderboard, leaderboardSort])

  const pickOpponent = useCallback(
    (username: string) => {
      const fromBoard = sortedDevelopers
        .map((dev) => dev.username)
        .find((name) => name !== username)
      if (fromBoard) return fromBoard
      return (
        JUDGE_PRESETS.map((preset) => preset.handle).find(
          (handle) => handle !== username
        ) ?? 'biilmann'
      )
    },
    [sortedDevelopers]
  )

  const startDuelFromStory = (username: string) => {
    setStoryOpen(false)
    const opponent = pickOpponent(username)
    setChallengerInput(username)
    setOpponentInput(opponent)
    void startDuel(username, opponent)
  }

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

  const scrollToArena = () => {
    arenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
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
    document.documentElement.dataset.overdrive = overdrive ? 'true' : 'false'
  }, [overdrive])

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

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      if (logoTimerRef.current) window.clearTimeout(logoTimerRef.current)
    },
    []
  )

  const totalHeroes = leaderboard?.stats.total_heroes ?? 0
  const recentBattles = leaderboard?.recent_battles ?? []
  const totalBattles = leaderboard?.stats.total_battles ?? 0

  return (
    <div className="relative min-h-screen overflow-x-hidden pb-20 text-[#fafafa]">
      <div ref={spotlightRef} className="spotlight-aura" aria-hidden="true" />

      {/* Floating header */}
      <header className="sticky top-3 z-40 px-3 sm:px-6">
        <div className="mx-auto flex max-w-[1680px] items-center justify-between rounded-full border border-white/10 bg-[#0b0b0f]/80 px-3 py-2 backdrop-blur-xl sm:px-4">
          <button
            type="button"
            onClick={handleLogoClick}
            aria-label="CommitQuest '26 emblem"
            className="flex items-center rounded-full py-1 pl-1 pr-3 transition-opacity hover:opacity-90"
          >
            <span className="mr-2 flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--accent)] font-display text-sm font-extrabold text-[#09090b]">
              CQ
            </span>
            <span className="font-display text-sm font-bold tracking-tight sm:text-base">
              '26
            </span>
          </button>

          <div className="flex items-center">
            <div className="mr-2 hidden items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 sm:flex">
              <span className="mr-2 h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              <span className="font-mono text-[10px] font-bold uppercase text-white/70">
                {totalHeroes} Legends Forged
              </span>
            </div>
            <button
              type="button"
              onClick={scrollToArena}
              className="rounded-full bg-white/10 px-3 py-2 font-mono text-[10px] font-bold uppercase text-white transition-colors hover:bg-[var(--accent)] hover:text-[#09090b] sm:px-4"
            >
              Enter Arena ⚔️
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1680px] px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:px-10 2xl:px-16">
        {/* Hero stage */}
        <section className="relative mx-auto text-center">
          <div className="absolute -top-2 right-0 hidden rotate-6 items-center rounded-full border border-[var(--accent)]/50 bg-[#0b0b0f] px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent)] shadow-[0_10px_40px_rgba(204,255,51,0.15)] md:flex">
            <Sparkles className="mr-1.5 h-3 w-3" />
            2026 Edition
          </div>

          <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.24em] text-[var(--accent)] sm:text-[10px]">
            <Sparkles className="mr-1.5 h-3 w-3" />
            2026 Developer RPG &amp; Unwrapped
          </div>

          <h1 className="mx-auto mt-6 font-display text-[clamp(1.75rem,7.9vw,8.5rem)] font-extrabold leading-[0.86] tracking-tight">
            <span className="mask-line">
              <span className="mask-reveal block">CODE IS</span>
            </span>
            <span className="mask-line">
              <span className="mask-reveal delay-1 block">
                <span className="text-stroke">MYTHOLOGY</span>
                <span className="text-[var(--accent)]">.</span>
                <span className="slash-accent" />
              </span>
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-white/55 sm:text-base">
            Every late-night push, weekend breakthrough, and shipped
            feature—reimagined as your 2026 legend.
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
                  {loadingHero ? 'Summoning…' : 'Unwrap Legend →'}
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
          ref={arenaRef}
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
            {/* Arena launcher */}
            <div className="mb-6 lg:col-span-7 lg:mb-0 lg:pr-4">
              <div className="relative h-full overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
                <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[var(--accent)]/10 blur-3xl" />
                <div className="relative">
                  <div className="flex flex-wrap items-center justify-between">
                    <h3 className="flex items-center font-display text-xl font-extrabold sm:text-2xl">
                      <Swords className="mr-2 h-5 w-5 text-[var(--accent)]" />
                      ARENA LAUNCHER
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setChallengerInput('biilmann')
                        setOpponentInput('wadewegner')
                        void startDuel('biilmann', 'wadewegner')
                      }}
                      className="mt-2 rounded-full border border-white/10 bg-black/20 px-3 py-1.5 font-mono text-[9px] font-bold uppercase text-white/55 transition-colors hover:border-[var(--accent)] hover:text-white sm:mt-0"
                    >
                      @biilmann vs @wadewegner
                    </button>
                  </div>

                  <p className="mt-3 max-w-md text-sm leading-relaxed text-white/45">
                    Summon two heroes, then step into the full-screen duel
                    stage.
                  </p>

                  <form
                    onSubmit={(event) => {
                      event.preventDefault()
                      void startDuel(challengerInput, opponentInput)
                    }}
                    className="mt-5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2">
                      <label className="mb-3 block sm:mb-0 sm:mr-2">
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
                          onChange={(event) =>
                            setOpponentInput(event.target.value)
                          }
                          placeholder="wadewegner"
                          className="w-full rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-white/25 focus:border-[var(--accent)] focus:outline-none"
                        />
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={loadingBattle}
                      className="mt-4 flex w-full items-center justify-center rounded-full bg-[var(--accent)] px-5 py-3 font-mono text-[11px] font-bold uppercase text-[#09090b] transition-transform hover:scale-[1.01] disabled:opacity-50"
                    >
                      {loadingBattle ? (
                        <>
                          <RefreshCw className="mr-2 h-3.5 w-3.5 animate-spin" />
                          Summoning Combatants…
                        </>
                      ) : (
                        <>
                          <Swords className="mr-2 h-3.5 w-3.5" />
                          Start Battle
                        </>
                      )}
                    </button>
                  </form>

                  {battleError && (
                    <div className="mt-4 rounded-2xl border border-red-500/40 bg-red-950/40 p-3 font-mono text-xs font-bold text-red-300">
                      {battleError}
                    </div>
                  )}

                  {recentBattles.length > 0 && (
                    <div className="mt-6 border-t border-white/10 pt-4">
                      <div className="mb-3 flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-white/40">
                        <span>Live Battle Log</span>
                        <span>{totalBattles}</span>
                      </div>
                      <div className="space-y-2">
                        {recentBattles.slice(0, 4).map((battle) => (
                          <div
                            key={battle.id}
                            className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/20 px-3 py-2"
                          >
                            <span className="min-w-0 truncate font-mono text-[10px] text-white/55">
                              <strong className="text-white">
                                @{battle.winner}
                              </strong>{' '}
                              defeated @
                              {battle.winner === battle.challenger
                                ? battle.opponent
                                : battle.challenger}
                            </span>
                            <span className="ml-2 shrink-0 rounded-full bg-[var(--accent)] px-2 py-0.5 font-mono text-[8px] font-bold uppercase text-[#09090b]">
                              Win
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Hall of fame */}
            <div className="lg:col-span-5 lg:pl-4">
              <div className="h-full rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
                <div className="mb-4 flex flex-wrap items-center justify-between">
                  <h3 className="flex items-center font-display text-xl font-extrabold sm:text-2xl">
                    <Trophy className="mr-2 h-5 w-5 text-[var(--accent)]" />
                    HALL OF FAME
                  </h3>
                  <span className="mt-2 font-mono text-[10px] uppercase text-white/40 sm:mt-0">
                    {totalHeroes} Legends
                  </span>
                </div>

                <div className="mb-4 flex flex-wrap">
                  {SORT_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLeaderboardSort(tab.id)}
                      className={`mr-2 mb-2 rounded-full border px-3 py-1.5 font-mono text-[9px] font-bold uppercase transition-colors ${
                        leaderboardSort === tab.id
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[#09090b]'
                          : 'border-white/10 bg-black/20 text-white/50 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {sortedDevelopers.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center font-mono text-[10px] uppercase tracking-wider text-white/35">
                    No legends unwrapped yet. Claim the first seat.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {sortedDevelopers.map((dev, index) => {
                      const value =
                        leaderboardSort === 'attack'
                          ? `${dev.attack} ATK`
                          : leaderboardSort === 'commits'
                            ? `${dev.commits_2026} CMT`
                            : `${dev.xp.toLocaleString()} XP`
                      return (
                        <button
                          key={dev.username}
                          type="button"
                          onClick={() => handleSummon(dev.username)}
                          className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-black/20 p-2.5 text-left transition-colors hover:border-[var(--accent)]"
                        >
                          <div className="flex min-w-0 items-center">
                            <span
                              className={`mr-2.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                                index < 3
                                  ? 'bg-[var(--accent)] text-[#09090b]'
                                  : 'bg-white/10 text-white/60'
                              }`}
                            >
                              {index + 1}
                            </span>
                            <img
                              src={dev.avatar_url}
                              alt=""
                              className="mr-3 h-8 w-8 shrink-0 rounded-full border border-white/15 object-cover"
                            />
                            <div className="min-w-0">
                              <div className="truncate font-display text-sm font-bold leading-none flex items-center">
                                <span>@{dev.username}</span>
                                {dev.quest_accepted && (
                                  <span className="ml-2 px-1.5 py-0.5 rounded-full bg-[#ccff33] text-[#09090b] font-mono text-[9px] font-bold uppercase shrink-0">
                                    ON QUEST
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 truncate font-mono text-[9px] text-white/40">
                                {dev.hero_class} • {dev.top_language}
                              </div>
                            </div>
                          </div>
                          <div className="ml-2 shrink-0 font-mono text-[10px] font-bold text-[var(--accent)]">
                            {value}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}

                {sortedDevelopers.length > 0 && (
                  <div className="mt-4 flex items-center rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent)]/[0.06] px-3 py-2">
                    <Crown className="mr-2 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <span className="min-w-0 truncate font-mono text-[10px] uppercase text-white/60">
                      Reigning legend: @{sortedDevelopers[0].username}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-20 border-t border-white/10 pt-10 text-center">
          <div className="font-display text-[clamp(2rem,7vw,6rem)] font-extrabold leading-none tracking-tight text-stroke">
            COMMITQUEST '26
          </div>
          <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.35em] text-white/30">
            Build • Ship • Merge • Deploy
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
          onBattleHero={(u) => {
            setStoryOpen(false)
            setChallengerInput(u)
            setBattleStageOpen(false)
            window.history.replaceState(null, '', `/vs/${u}`)
            setVsHero(hero)
          }}
          onQuestAccepted={() => void fetchLeaderboard()}
        />
      )}

      {vsHero && (
        <div className="fixed inset-0 z-40 overflow-y-auto">
          <VsChallengeView
            hero={vsHero}
            loadingBattle={loadingBattle}
            onCompare={(friend) => {
              void startDuelFromStory(vsHero.username, friend)
            }}
            onBackHome={() => {
              setVsHero(null)
              window.history.replaceState(null, '', '/')
            }}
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
