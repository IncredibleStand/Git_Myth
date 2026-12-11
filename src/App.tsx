import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Sparkles, Trophy } from 'lucide-react'
import { BattleArena } from './components/BattleArena'
import { StoryDeckModal } from './components/StoryDeckModal'
import { SummoningRitual } from './components/SummoningRitual'
import type { BattleResponse, Hero, LeaderboardResponse } from './types'

const JUDGE_PRESETS = ['biilmann', 'wadewegner', 'torvalds', 'gaearon']
type LeaderboardSort = 'xp' | 'attack' | 'commits'

export function App() {
  const searchInputRef = useRef<HTMLInputElement>(null)
  const arenaRef = useRef<HTMLDivElement>(null)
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

  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null)
  const [leaderboardSort, setLeaderboardSort] = useState<LeaderboardSort>('xp')

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch('/api/leaderboard')
      if (res.ok) {
        const data = (await res.json()) as LeaderboardResponse
        setLeaderboard(data)
      }
    } catch {
      // Silently ignore leaderboard refresh errors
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
        const data = (await res.json()) as {
          hero?: Hero
          error?: string
        }

        if (!res.ok || !data.hero) {
          throw new Error(data.error || 'Failed to unwrap developer.')
        }

        setHero(data.hero)
        setStoryOpen(true)
        window.history.replaceState(null, '', `/hero/${clean}`)
        void fetchLeaderboard()
      } catch (err) {
        setHeroError(err instanceof Error ? err.message : 'Something went wrong.')
      } finally {
        setLoadingHero(false)
      }
    },
    [fetchLeaderboard]
  )

  const runBattle = async (cUser: string, oUser: string) => {
    const c = cUser.trim().replace(/^@/, '').toLowerCase()
    const o = oUser.trim().replace(/^@/, '').toLowerCase()
    if (!c || !o) return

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
    } catch (err) {
      setBattleError(err instanceof Error ? err.message : 'Battle failed.')
    } finally {
      setLoadingBattle(false)
    }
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

  useEffect(() => {
    void fetchLeaderboard()
    const match = window.location.pathname.match(/^\/hero\/([^/]+)/)
    if (match && match[1]) {
      void unwrapHero(decodeURIComponent(match[1]))
    }
  }, [fetchLeaderboard, unwrapHero])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const totalHeroes = leaderboard?.stats.total_heroes ?? 0

  return (
    <div
      className="min-h-screen bg-[#09090b] text-[#fafafa] overflow-x-hidden pb-20"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(204, 255, 51, 0.12), transparent 70%)',
      }}
    >
      {/* Minimal Top Bar */}
      <header className="max-w-6xl mx-auto px-4 py-5 flex flex-wrap items-center justify-between">
        <div className="flex items-center mr-3">
          <div className="w-9 h-9 rounded-2xl bg-[#ccff33] text-[#09090b] flex items-center justify-center font-mono font-black text-sm mr-3 shrink-0">
            CQ
          </div>
          <span className="font-bold tracking-tight text-base sm:text-lg">
            CommitQuest &apos;26
          </span>
        </div>

        <div className="px-3.5 py-1.5 rounded-full border border-zinc-800 bg-[#141418] font-mono text-xs flex items-center">
          <span className="w-2 h-2 rounded-full bg-emerald-400 mr-2 animate-pulse" />
          <span>{totalHeroes} Heroes Unwrapped</span>
        </div>
      </header>

      {/* Centered RPG Guild Hero */}
      <main className="max-w-6xl mx-auto px-4 pt-8 sm:pt-14">
        <section className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center px-3.5 py-1 rounded-full border border-zinc-800 bg-[#141418] font-mono text-[11px] uppercase tracking-widest text-[#ccff33] mb-6">
            <Sparkles className="w-3 h-3 mr-1.5" />
            2026 Developer RPG &amp; Unwrapped
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[0.98] mb-5">
            Every commit tells a legend.
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-xl mx-auto mb-8">
            Forge your 2026 GitHub history into an interactive 8-slide RPG
            chronicle, custom combat stats, and head-to-head arena duels.
          </p>

          {/* Pill Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void unwrapHero(usernameInput)
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center p-1.5 rounded-3xl sm:rounded-full border border-zinc-700 bg-[#141418] max-w-xl mx-auto mb-5"
          >
            <div className="flex items-center flex-1 pl-4 pr-2 py-2.5 sm:py-0">
              <span className="font-mono text-sm font-bold text-zinc-500 mr-1">
                @
              </span>
              <input
                ref={searchInputRef}
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="github-username"
                className="w-full bg-transparent font-mono text-sm text-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loadingHero}
              className="px-6 py-3 rounded-2xl sm:rounded-full bg-[#ccff33] text-[#09090b] font-mono text-xs font-bold uppercase hover:bg-[#d9ff66] disabled:opacity-50 cursor-pointer shrink-0"
            >
              {loadingHero ? 'Summoning...' : 'Unwrap 2026 →'}
            </button>
          </form>

          {/* Rounded Preset Pills */}
          <div className="flex flex-wrap items-center justify-center text-xs font-mono mb-8">
            {JUDGE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => void unwrapHero(preset)}
                className="mr-2 mb-2 px-3.5 py-1.5 rounded-full border border-zinc-800 bg-[#141418] hover:border-[#ccff33] text-zinc-300 hover:text-white font-bold transition-colors cursor-pointer"
              >
                @{preset}
              </button>
            ))}
          </div>

          {/* Circular Avatar Strip */}
          {sortedDevelopers.length > 0 && (
            <div className="flex items-center justify-center flex-wrap">
              {sortedDevelopers.slice(0, 10).map((dev) => (
                <button
                  key={dev.username}
                  type="button"
                  onClick={() => void unwrapHero(dev.username)}
                  title={`@${dev.username} — ${dev.hero_class}`}
                  className="mr-2.5 mb-2 group cursor-pointer"
                >
                  <img
                    src={dev.avatar_url}
                    alt={dev.username}
                    className="w-10 h-10 rounded-full border-2 border-zinc-800 group-hover:border-[#ccff33] transition-colors object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {heroError && (
            <div className="mt-4 p-3.5 rounded-2xl border border-red-500/40 bg-red-950/40 font-mono text-xs font-bold text-red-300">
              {heroError}
            </div>
          )}

          {loadingHero && (
            <div className="mt-8 text-left">
              <SummoningRitual username={summoningUser} />
            </div>
          )}
        </section>

        {/* Battle Arena + Global Leaderboard */}
        <section ref={arenaRef} className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 lg:pr-4 mb-8 lg:mb-0">
            <BattleArena
              challengerInput={challengerInput}
              opponentInput={opponentInput}
              onChallengerChange={setChallengerInput}
              onOpponentChange={setOpponentInput}
              onRunBattle={runBattle}
              loadingBattle={loadingBattle}
              battleError={battleError}
              battleResult={battleResult}
              recentBattles={leaderboard?.recent_battles ?? []}
              totalBattles={leaderboard?.stats.total_battles ?? 0}
            />
          </div>

          <div className="lg:col-span-6 lg:pl-4">
            <div className="rounded-3xl border border-zinc-800 bg-[#141418] text-white p-6 sm:p-7 h-full">
              <div className="flex flex-wrap items-center justify-between mb-5">
                <h2 className="text-lg font-bold uppercase flex items-center mr-2 mb-2 sm:mb-0">
                  <Trophy className="w-5 h-5 mr-2 text-[#ccff33]" />
                  2026 Global Leaderboard
                </h2>
                <span className="font-mono text-xs text-zinc-400">
                  {totalHeroes} Heroes
                </span>
              </div>

              <div className="flex flex-wrap mb-4">
                {(
                  [
                    { id: 'xp', label: 'Top XP' },
                    { id: 'attack', label: 'Highest Attack' },
                    { id: 'commits', label: 'Most 2026 Commits' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLeaderboardSort(tab.id)}
                    className={`mr-2 mb-2 px-3 py-1.5 rounded-full border font-mono text-[11px] font-bold uppercase cursor-pointer ${
                      leaderboardSort === tab.id
                        ? 'bg-[#ccff33] text-[#09090b] border-[#ccff33]'
                        : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {sortedDevelopers.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-zinc-700 text-center font-mono text-xs text-zinc-400">
                  No heroes unwrapped yet. Click a preset above to claim #1!
                </div>
              ) : (
                <div className="space-y-2">
                  {sortedDevelopers.map((dev, idx) => (
                    <button
                      key={dev.username}
                      type="button"
                      onClick={() => void unwrapHero(dev.username)}
                      className="w-full text-left p-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 hover:border-[#ccff33] transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center min-w-0 mr-2">
                        <span
                          className={`font-mono text-xs font-bold px-2 py-0.5 rounded-full mr-2.5 shrink-0 ${
                            idx < 3
                              ? 'bg-[#ccff33] text-[#09090b]'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <img
                          src={dev.avatar_url}
                          alt={dev.username}
                          className="w-8 h-8 rounded-full border border-zinc-700 mr-3 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-sm leading-none truncate">
                            @{dev.username}
                          </div>
                          <div className="font-mono text-[11px] text-zinc-400 mt-1 truncate">
                            {dev.hero_class} • {dev.top_language}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono text-xs font-bold text-[#ccff33] shrink-0">
                        {leaderboardSort === 'attack'
                          ? `${dev.attack} ATK`
                          : leaderboardSort === 'commits'
                            ? `${dev.commits_2026} CMT`
                            : `${dev.xp.toLocaleString()} XP`}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Subtle Netlify Watermark */}
      <div className="fixed bottom-4 right-4 z-30 opacity-60 hover:opacity-100 transition-opacity font-mono text-[11px] text-zinc-400 pointer-events-none">
        Built with Netlify
      </div>

      {/* Full-Screen Story Deck Modal */}
      {storyOpen && hero && (
        <StoryDeckModal
          hero={hero}
          onClose={() => setStoryOpen(false)}
          onBattleHero={(u) => {
            setStoryOpen(false)
            setChallengerInput(u)
            arenaRef.current?.scrollIntoView({ behavior: 'smooth' })
          }}
        />
      )}
    </div>
  )
}

export default App
