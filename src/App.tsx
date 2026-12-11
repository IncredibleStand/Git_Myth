import { useCallback, useEffect, useState } from 'react'
import {
  Check,
  Code2,
  Copy,
  Database,
  Flame,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Sword,
  Terminal,
  Trophy,
  X,
  Zap,
} from 'lucide-react'
import type {
  BattleResponse,
  Hero,
  LeaderboardResponse,
} from './types'

const JUDGE_PRESETS = ['biilmann', 'wadewegner', 'torvalds', 'gaearon']

const SQL_SCHEMA = `CREATE TABLE developers (
  username TEXT PRIMARY KEY,
  avatar_url TEXT NOT NULL,
  name TEXT,
  public_repos INTEGER DEFAULT 0,
  followers INTEGER DEFAULT 0,
  commits_2026 INTEGER DEFAULT 0,
  top_language TEXT NOT NULL,
  hero_class TEXT NOT NULL,
  hero_title TEXT NOT NULL,
  level INTEGER NOT NULL,
  xp INTEGER NOT NULL,
  attack INTEGER NOT NULL,
  defense INTEGER NOT NULL,
  speed INTEGER NOT NULL,
  signature_weapon TEXT NOT NULL,
  saga TEXT NOT NULL,
  roast TEXT NOT NULL,
  quest_2027 TEXT NOT NULL,
  models_used JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE battles (
  id SERIAL PRIMARY KEY,
  challenger TEXT NOT NULL REFERENCES developers(username) ON DELETE CASCADE,
  opponent TEXT NOT NULL REFERENCES developers(username) ON DELETE CASCADE,
  winner TEXT NOT NULL,
  commentary TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_developers_xp ON developers(xp DESC);`

function StatBar({
  label,
  value,
  icon,
}: {
  label: string
  value: number
  icon: React.ReactNode
}) {
  return (
    <div className="mb-3 last:mb-0">
      <div className="flex items-center justify-between text-xs font-mono font-bold uppercase mb-1">
        <span className="flex items-center">
          <span className="mr-1.5">{icon}</span>
          {label}
        </span>
        <span>{value}/99</span>
      </div>
      <div className="w-full h-3 bg-[#fafafa] border-2 border-[#09090b]">
        <div
          className="h-full bg-[#09090b] transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  )
}

export function App() {
  const [usernameInput, setUsernameInput] = useState('')
  const [hero, setHero] = useState<Hero | null>(null)
  const [dataSource, setDataSource] = useState<string | null>(null)
  const [latencyMs, setLatencyMs] = useState<number | null>(null)
  const [loadingHero, setLoadingHero] = useState(false)
  const [heroError, setHeroError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const [challengerInput, setChallengerInput] = useState('biilmann')
  const [opponentInput, setOpponentInput] = useState('wadewegner')
  const [battleResult, setBattleResult] = useState<BattleResponse | null>(null)
  const [loadingBattle, setLoadingBattle] = useState(false)
  const [battleError, setBattleError] = useState<string | null>(null)

  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null)
  const [showArchModal, setShowArchModal] = useState(false)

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

      const start = performance.now()
      try {
        const res = await fetch('/api/unwrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: clean, refresh }),
        })
        const elapsed = Math.round(performance.now() - start)
        const data = (await res.json()) as {
          source?: string
          hero?: Hero
          error?: string
        }

        if (!res.ok || !data.hero) {
          throw new Error(data.error || 'Failed to unwrap developer.')
        }

        setHero(data.hero)
        setDataSource(data.source || 'netlify-ai-gateway-live')
        setLatencyMs(elapsed)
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

  const copyShareLink = async () => {
    if (!hero) return
    const url = `${window.location.origin}/hero/${hero.username}`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  useEffect(() => {
    void fetchLeaderboard()
    const match = window.location.pathname.match(/^\/hero\/([^/]+)/)
    if (match && match[1]) {
      void unwrapHero(decodeURIComponent(match[1]))
    }
  }, [fetchLeaderboard, unwrapHero])

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#09090b] pb-16">
      {/* Top Bar */}
      <header className="border-b-2 border-[#09090b] bg-white">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between">
          <div className="flex items-center">
            <div className="w-9 h-9 bg-[#09090b] text-white flex items-center justify-center font-mono font-bold text-lg mr-3">
              CQ
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight uppercase leading-none">
                CommitQuest
              </h1>
              <p className="text-xs font-mono text-zinc-600 mt-0.5">
                2026 DEVELOPER RPG &amp; UNWRAPPED
              </p>
            </div>
          </div>

          <div className="flex items-center mt-3 sm:mt-0">
            <button
              type="button"
              onClick={() => setShowArchModal(true)}
              className="px-3 py-2 border-2 border-[#09090b] bg-white hover:bg-[#09090b] hover:text-white font-mono text-xs font-bold uppercase transition-colors brutal-shadow-sm flex items-center cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5 mr-1.5" />
              Under the Hood
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-8">
        {/* Hero Search & Judge Presets */}
        <section className="border-2 border-[#09090b] bg-white p-6 brutal-shadow mb-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-5">
            <div>
              <span className="inline-block px-2 py-0.5 bg-[#09090b] text-white font-mono text-xs font-bold uppercase mb-2">
                Netlify Unwrapped Hackathon
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Turn Your 2026 GitHub Year into an RPG Hero
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Powered by <span className="font-mono font-semibold text-[#09090b]">Netlify AI Gateway</span> (Gemini 3.8 Flash + Claude Sonnet 5.5) &amp; <span className="font-mono font-semibold text-[#09090b]">Netlify Database</span> (Postgres).
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void unwrapHero(usernameInput)
            }}
            className="flex flex-col sm:flex-row"
          >
            <div className="relative flex-1 mb-3 sm:mb-0 sm:mr-3">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Enter GitHub username (e.g. biilmann)"
                className="w-full pl-10 pr-4 py-3 border-2 border-[#09090b] bg-[#fafafa] font-mono text-sm focus:outline-none focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={loadingHero}
              className="px-6 py-3 border-2 border-[#09090b] bg-[#09090b] text-white font-mono text-sm font-bold uppercase hover:bg-zinc-800 disabled:opacity-50 brutal-shadow-sm cursor-pointer flex items-center justify-center"
            >
              {loadingHero ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Unwrapping...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Unwrap 2026
                </>
              )}
            </button>
          </form>

          {/* 1-Click Judge Presets */}
          <div className="mt-4 pt-4 border-t border-zinc-200 flex flex-wrap items-center">
            <span className="text-xs font-mono font-bold uppercase text-zinc-500 mr-3 mb-2">
              1-Click Judge Presets:
            </span>
            {JUDGE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => void unwrapHero(preset)}
                className="mr-2 mb-2 px-3 py-1 border-2 border-[#09090b] bg-[#fafafa] hover:bg-[#09090b] hover:text-white font-mono text-xs font-bold transition-colors cursor-pointer"
              >
                @{preset}
              </button>
            ))}
          </div>

          {heroError && (
            <div className="mt-4 p-3 border-2 border-[#09090b] bg-zinc-100 font-mono text-xs font-bold text-red-700">
              ERROR: {heroError}
            </div>
          )}
        </section>

        {/* Interactive RPG Character Card */}
        {hero && (
          <section className="border-2 border-[#09090b] bg-white p-6 brutal-shadow-lg mb-8">
            {/* Telemetry & Actions Header */}
            <div className="flex flex-wrap items-center justify-between pb-4 mb-6 border-b-2 border-[#09090b]">
              <div className="flex items-center mb-2 sm:mb-0">
                <span className="inline-flex items-center px-2.5 py-1 border-2 border-[#09090b] bg-[#fafafa] font-mono text-xs font-bold">
                  <Database className="w-3.5 h-3.5 mr-1.5" />
                  {dataSource === 'netlify-database-cache'
                    ? 'Netlify Database (<100ms Cache)'
                    : 'Netlify AI Gateway (Multi-Model Live)'}
                  {latencyMs !== null && ` • ${latencyMs}ms`}
                </span>
              </div>

              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => void unwrapHero(hero.username, true)}
                  disabled={loadingHero}
                  className="mr-2 px-3 py-1.5 border-2 border-[#09090b] bg-white hover:bg-[#09090b] hover:text-white font-mono text-xs font-bold uppercase flex items-center cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Re-roll AI
                </button>
                <button
                  type="button"
                  onClick={() => void copyShareLink()}
                  className="px-3 py-1.5 border-2 border-[#09090b] bg-[#09090b] text-white hover:bg-zinc-800 font-mono text-xs font-bold uppercase flex items-center cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1.5" />
                      Copy Share Link
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Card Body */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Column: Identity & Stats */}
              <div className="lg:col-span-5 lg:pr-6 lg:border-r-2 lg:border-[#09090b] mb-6 lg:mb-0">
                <div className="flex items-start mb-5">
                  <img
                    src={hero.avatar_url}
                    alt={hero.username}
                    className="w-20 h-20 border-2 border-[#09090b] mr-4 object-cover bg-[#fafafa]"
                  />
                  <div>
                    <span className="inline-block px-2 py-0.5 bg-[#09090b] text-white font-mono text-xs font-bold uppercase mb-1">
                      {hero.hero_class}
                    </span>
                    <h3 className="text-2xl font-bold leading-tight">
                      {hero.name || hero.username}
                    </h3>
                    <p className="font-mono text-xs text-zinc-600">
                      @{hero.username} • {hero.top_language}
                    </p>
                    <p className="text-xs font-semibold italic mt-1">
                      &ldquo;{hero.hero_title}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Level & XP */}
                <div className="p-3 border-2 border-[#09090b] bg-[#fafafa] mb-5">
                  <div className="flex items-center justify-between font-mono text-xs font-bold mb-1">
                    <span>LEVEL {hero.level}</span>
                    <span>{hero.xp.toLocaleString()} XP</span>
                  </div>
                  <div className="w-full h-2.5 bg-white border border-[#09090b]">
                    <div
                      className="h-full bg-[#09090b]"
                      style={{ width: `${Math.min(100, (hero.xp % 1000) / 10)}%` }}
                    />
                  </div>
                  <div className="flex justify-between font-mono text-[11px] text-zinc-600 mt-2">
                    <span>{hero.commits_2026} commits (2026)</span>
                    <span>{hero.public_repos} repos</span>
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
                <div className="p-3 border-2 border-[#09090b] bg-white">
                  <div className="font-mono text-[11px] font-bold uppercase text-zinc-500">
                    Signature Weapon
                  </div>
                  <div className="font-bold text-sm mt-0.5">
                    {hero.signature_weapon}
                  </div>
                </div>
              </div>

              {/* Right Column: Narrative */}
              <div className="lg:col-span-7 lg:pl-6 flex flex-col justify-between">
                <div>
                  <div className="mb-5 p-4 border-2 border-[#09090b] bg-[#fafafa]">
                    <div className="font-mono text-xs font-bold uppercase mb-1.5 flex items-center">
                      <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                      2026 Hero&apos;s Saga
                    </div>
                    <p className="text-sm leading-relaxed">{hero.saga}</p>
                  </div>

                  <div className="mb-5 p-4 border-2 border-[#09090b] bg-[#fafafa]">
                    <div className="font-mono text-xs font-bold uppercase mb-1.5 flex items-center">
                      <Flame className="w-3.5 h-3.5 mr-1.5" />
                      Commit Roast
                    </div>
                    <p className="text-sm leading-relaxed">{hero.roast}</p>
                  </div>

                  <div className="p-4 border-2 border-[#09090b] bg-[#09090b] text-white">
                    <div className="font-mono text-xs font-bold uppercase mb-1.5">
                      2027 Quest Prophecy
                    </div>
                    <p className="text-sm font-medium leading-relaxed">
                      {hero.quest_2027}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-200 flex items-center justify-between font-mono text-[11px] text-zinc-500">
                  <span>
                    Models: {Array.isArray(hero.models_used) ? hero.models_used.join(' + ') : 'gemini-3.8-flash + claude-sonnet-5-5'}
                  </span>
                  <span>Stored in Netlify Database</span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Battle Arena + Leaderboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Head-to-Head Battle Arena */}
          <section className="lg:col-span-6 lg:pr-4 mb-8 lg:mb-0">
            <div className="border-2 border-[#09090b] bg-white p-6 brutal-shadow h-full">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold uppercase flex items-center">
                  <Sword className="w-5 h-5 mr-2" />
                  Head-to-Head Battle Arena
                </h2>
                <button
                  type="button"
                  onClick={() => void runBattle('biilmann', 'wadewegner')}
                  disabled={loadingBattle}
                  className="px-2.5 py-1 border-2 border-[#09090b] bg-[#fafafa] hover:bg-[#09090b] hover:text-white font-mono text-[11px] font-bold uppercase cursor-pointer"
                >
                  Battle: @biilmann vs @wadewegner
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void runBattle(challengerInput, opponentInput)
                }}
                className="mb-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 mb-3">
                  <div className="mb-2 sm:mb-0 sm:mr-2">
                    <label className="block font-mono text-[11px] font-bold uppercase mb-1">
                      Challenger
                    </label>
                    <input
                      type="text"
                      value={challengerInput}
                      onChange={(e) => setChallengerInput(e.target.value)}
                      placeholder="biilmann"
                      className="w-full px-3 py-2 border-2 border-[#09090b] bg-[#fafafa] font-mono text-xs focus:outline-none focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] font-bold uppercase mb-1">
                      Opponent
                    </label>
                    <input
                      type="text"
                      value={opponentInput}
                      onChange={(e) => setOpponentInput(e.target.value)}
                      placeholder="wadewegner"
                      className="w-full px-3 py-2 border-2 border-[#09090b] bg-[#fafafa] font-mono text-xs focus:outline-none focus:bg-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loadingBattle}
                  className="w-full py-2.5 border-2 border-[#09090b] bg-[#09090b] text-white font-mono text-xs font-bold uppercase hover:bg-zinc-800 disabled:opacity-50 cursor-pointer flex items-center justify-center"
                >
                  {loadingBattle ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 mr-2 animate-spin" />
                      Simulating Clash...
                    </>
                  ) : (
                    <>
                      <Sword className="w-3.5 h-3.5 mr-2" />
                      Fight!
                    </>
                  )}
                </button>
              </form>

              {battleError && (
                <div className="p-3 border-2 border-[#09090b] bg-zinc-100 font-mono text-xs font-bold text-red-700 mb-4">
                  {battleError}
                </div>
              )}

              {battleResult && (
                <div className="border-2 border-[#09090b] bg-[#fafafa] p-4">
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-300">
                    <span className="font-mono text-xs font-bold uppercase">
                      Winner: @{battleResult.outcome.winner}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-600">
                      {battleResult.outcome.rounds} Rounds
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed">
                    {battleResult.commentary}
                  </p>
                </div>
              )}

              {/* Recent Battles Feed */}
              {leaderboard && leaderboard.recent_battles.length > 0 && (
                <div className="mt-6 pt-4 border-t-2 border-[#09090b]">
                  <h3 className="font-mono text-xs font-bold uppercase text-zinc-500 mb-3">
                    Recent Battles ({leaderboard.stats.total_battles})
                  </h3>
                  <div className="space-y-2">
                    {leaderboard.recent_battles.slice(0, 5).map((b) => (
                      <div
                        key={b.id}
                        className="p-2.5 border border-[#09090b] bg-[#fafafa] text-xs flex items-center justify-between"
                      >
                        <span className="font-mono">
                          <strong>@{b.challenger}</strong> vs{' '}
                          <strong>@{b.opponent}</strong>
                        </span>
                        <span className="px-2 py-0.5 bg-[#09090b] text-white font-mono text-[10px] font-bold uppercase">
                          W: @{b.winner}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Live 2026 Global Leaderboard */}
          <section className="lg:col-span-6 lg:pl-4">
            <div className="border-2 border-[#09090b] bg-white p-6 brutal-shadow h-full">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold uppercase flex items-center">
                  <Trophy className="w-5 h-5 mr-2" />
                  2026 Global Leaderboard
                </h2>
                <span className="font-mono text-xs font-bold text-zinc-500">
                  {leaderboard?.stats.total_heroes ?? 0} Heroes
                </span>
              </div>

              {!leaderboard || leaderboard.developers.length === 0 ? (
                <div className="p-6 border-2 border-dashed border-zinc-300 text-center font-mono text-xs text-zinc-500">
                  No heroes unwrapped yet. Click a preset above to claim #1!
                </div>
              ) : (
                <div className="space-y-2">
                  {leaderboard.developers.map((dev, idx) => (
                    <button
                      key={dev.username}
                      type="button"
                      onClick={() => void unwrapHero(dev.username)}
                      className="w-full text-left p-3 border-2 border-[#09090b] bg-[#fafafa] hover:bg-[#09090b] hover:text-white transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center">
                        <span className="font-mono text-xs font-bold w-6">
                          #{idx + 1}
                        </span>
                        <img
                          src={dev.avatar_url}
                          alt={dev.username}
                          className="w-8 h-8 border border-[#09090b] mr-3 bg-white"
                        />
                        <div>
                          <div className="font-bold text-sm leading-none">
                            @{dev.username}
                          </div>
                          <div className="font-mono text-[11px] opacity-75 mt-1">
                            {dev.hero_class} • Lvl {dev.level}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono text-xs font-bold">
                        {dev.xp.toLocaleString()} XP
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Under the Hood Architecture Modal */}
      {showArchModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-[#09090b] brutal-shadow-lg max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#09090b]">
              <h3 className="font-bold text-lg uppercase flex items-center">
                <Code2 className="w-5 h-5 mr-2" />
                Under the Hood: Netlify Primitives
              </h3>
              <button
                type="button"
                onClick={() => setShowArchModal(false)}
                className="p-1 border-2 border-[#09090b] hover:bg-[#09090b] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="p-3 border-2 border-[#09090b] bg-[#fafafa]">
                <div className="font-mono text-xs font-bold uppercase mb-1">
                  1. Netlify AI Gateway (Multi-Model Parallel Routing)
                </div>
                <p className="text-xs text-zinc-700">
                  Zero hardcoded API keys.{' '}
                  <code>@google/genai</code> (<code>gemini-3.8-flash</code>)
                  generates structured JSON RPG stats, while{' '}
                  <code>@anthropic-ai/sdk</code> (<code>claude-sonnet-5-5</code>)
                  writes the 2026 Saga, Commit Roast, and 2027 Prophecy in parallel.
                </p>
              </div>

              <div className="p-3 border-2 border-[#09090b] bg-[#fafafa]">
                <div className="font-mono text-xs font-bold uppercase mb-1">
                  2. Netlify Database (Postgres + Caching)
                </div>
                <p className="text-xs text-zinc-700 mb-2">
                  <code>getDatabase()</code> from <code>@netlify/database</code>{' '}
                  caches unwrapped heroes in Postgres for &lt;100ms repeat
                  lookups and persists all head-to-head battles.
                </p>
                <pre className="p-3 bg-[#09090b] text-white font-mono text-[11px] overflow-x-auto">
                  {SQL_SCHEMA}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
