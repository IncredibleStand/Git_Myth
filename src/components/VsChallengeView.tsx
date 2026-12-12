import { useState } from 'react'
import { ArrowLeft, Check, Copy, Crown, Swords } from 'lucide-react'
import type { Hero } from '../types'

interface VsChallengeViewProps {
  hero: Hero
  loadingBattle: boolean
  onCompare: (friendUsername: string) => void
  onBackHome: () => void
  friend?: Hero | null
  loadingFriend?: boolean
  compareError?: string | null
  onSettle?: () => void
}

function ProfileAnchor({ username }: { username: string }) {
  return (
    <a
      href={`https://github.com/${username}`}
      target="_blank"
      rel="noopener noreferrer"
      className="underline decoration-[#ccff33]/50 underline-offset-4 hover:text-[#ccff33]"
    >
      @{username}
    </a>
  )
}

export function VsChallengeView({
  hero,
  loadingBattle,
  onCompare,
  onBackHome,
  friend = null,
  loadingFriend = false,
  compareError = null,
  onSettle,
}: VsChallengeViewProps) {
  const [friendInput, setFriendInput] = useState('')
  const [copied, setCopied] = useState(false)

  const copyChallengeLink = async () => {
    const url = `https://commit-quest.netlify.app/vs/${hero.username}`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const metrics = friend
    ? [
        {
          label: 'COMMITS',
          a: hero.commits_2026,
          b: friend.commits_2026,
        },
        {
          label: 'LONGEST STREAK',
          a: hero.longest_streak ?? 14,
          b: friend.longest_streak ?? 14,
        },
        {
          label: 'ACTIVE DAYS',
          a: hero.active_days ?? 120,
          b: friend.active_days ?? 120,
        },
        {
          label: 'STARS',
          a: hero.stars ?? 0,
          b: friend.stars ?? 0,
        },
      ]
    : []

  const winsA = metrics.filter((metric) => metric.a > metric.b).length
  const winsB = metrics.filter((metric) => metric.b > metric.a).length
  const winner =
    friend && winsB > winsA
      ? friend
      : hero
  const score = friend
    ? `${Math.max(winsA, winsB)}–${Math.min(winsA, winsB)}`
    : ''

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070709] px-4 py-10 text-[#fafafa] sm:py-12">
      <div className="w-full max-w-xl text-center">
        <div className="mb-5 font-mono text-[10px] font-bold uppercase tracking-widest text-white/50">
          HEAD TO HEAD • 2026
        </div>

        <div className="mb-7 flex items-start justify-center">
          <div className="relative w-24 sm:w-28">
            {friend && winner.username === hero.username && (
              <div className="absolute -top-6 left-1/2 z-10 flex -translate-x-1/2 items-center rounded-full bg-[#ccff33] px-2.5 py-1 font-mono text-[8px] font-black uppercase text-[#09090b]">
                <Crown className="mr-1 h-3 w-3" />
                Winner
              </div>
            )}
            <a
              href={`https://github.com/${hero.username}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open @${hero.username} on GitHub`}
              className="block"
            >
              <img
                src={hero.avatar_url}
                alt={hero.username}
                className="h-24 w-24 rounded-full border-2 border-[#ccff33] object-cover sm:h-28 sm:w-28"
              />
            </a>
            <div className="mt-2 truncate text-center font-mono text-[9px] font-bold text-white/70">
              @{hero.username}
            </div>
          </div>

          <div className="mx-4 mt-8 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ff3898] font-mono text-xs font-black text-[#09090b]">
            VS
          </div>

          <div className="relative w-24 sm:w-28">
            {friend && winner.username === friend.username && (
              <div className="absolute -top-6 left-1/2 z-10 flex -translate-x-1/2 items-center rounded-full bg-[#ccff33] px-2.5 py-1 font-mono text-[8px] font-black uppercase text-[#09090b]">
                <Crown className="mr-1 h-3 w-3" />
                Winner
              </div>
            )}
            {friend ? (
              <a
                href={`https://github.com/${friend.username}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open @${friend.username} on GitHub`}
                className="block"
              >
                <img
                  src={friend.avatar_url}
                  alt={friend.username}
                  className="h-24 w-24 rounded-full border-2 border-[#ff3898] object-cover sm:h-28 sm:w-28"
                />
              </a>
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-white/30 bg-white/[0.04] font-display text-2xl font-black text-white/40 sm:h-28 sm:w-28">
                ?
              </div>
            )}
            <div className="mt-2 truncate text-center font-mono text-[9px] font-bold text-white/70">
              {friend ? `@${friend.username}` : 'mystery challenger'}
            </div>
          </div>
        </div>

        {friend ? (
          <>
            <h1 className="mb-3 font-display text-[clamp(2rem,6vw,3.5rem)] font-extrabold leading-[1.02] tracking-tight">
              @{winner.username}{' '}
              <span className="text-[#ccff33]">takes it</span>
            </h1>
            <div className="mb-8 inline-flex items-center rounded-full bg-white/10 px-3.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white/70">
              {score} on the four that count
            </div>

            <div className="mb-8 rounded-3xl border border-white/10 bg-white/[0.03] p-4 text-left sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/45">
                  The Scoreboard
                </div>
                <div className="font-mono text-[8px] uppercase text-white/25">
                  2026
                </div>
              </div>

              {metrics.map((metric) => {
                const total = Math.max(1, metric.a + metric.b)
                const shareA = (metric.a / total) * 100
                const aWins = metric.a >= metric.b
                return (
                  <div key={metric.label} className="mb-4 last:mb-0">
                    <div className="mb-1 flex items-center justify-between font-mono text-[9px] uppercase">
                      <span
                        className={
                          aWins
                            ? 'font-bold text-[#ccff33]'
                            : 'text-white/45'
                        }
                      >
                        {metric.a.toLocaleString()}
                      </span>
                      <span className="text-white/40">{metric.label}</span>
                      <span
                        className={
                          !aWins
                            ? 'font-bold text-[#ccff33]'
                            : 'text-white/45'
                        }
                      >
                        {metric.b.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="mr-0.5 h-full rounded-full"
                        style={{
                          width: `${shareA}%`,
                          backgroundColor: aWins ? '#00FF00' : '#ff3898',
                        }}
                      />
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${100 - shareA}%`,
                          backgroundColor: !aWins ? '#00FF00' : '#3f3f46',
                        }}
                      />
                    </div>
                  </div>
                )
              })}

              <div className="mt-4 border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center justify-between border-b border-white/10 py-2 font-mono text-[9px] uppercase">
                  <span className="mr-2 mb-1 text-white/45">Busiest month</span>
                  <span className="mb-1">
                    <strong className="text-white">@{hero.username}</strong>{' '}
                    {hero.best_month ?? 'August'}{' '}
                    <span className="mx-1 text-white/25">vs</span>{' '}
                    <strong className="text-white">@{friend.username}</strong>{' '}
                    {friend.best_month ?? 'August'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between py-2 font-mono text-[9px] uppercase">
                  <span className="mr-2 mb-1 text-white/45">Top language</span>
                  <span className="mb-1">
                    <strong className="text-white">@{hero.username}</strong>{' '}
                    {hero.top_language}{' '}
                    <span className="mx-1 text-white/25">vs</span>{' '}
                    <strong className="text-white">@{friend.username}</strong>{' '}
                    {friend.top_language}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={onSettle}
                disabled={loadingBattle}
                className="mb-3 inline-flex items-center rounded-full bg-[#ccff33] px-6 py-3 font-mono text-xs font-bold uppercase text-[#09090b] hover:bg-[#d9ff66] disabled:opacity-50"
              >
                <Swords className="mr-2 h-3.5 w-3.5" />
                {loadingBattle ? 'Summoning combatants…' : '⚔️ Settle it in the arena'}
              </button>
              <button
                type="button"
                onClick={() => void copyChallengeLink()}
                className="mb-4 inline-flex items-center rounded-full border border-white/20 px-5 py-2.5 font-mono text-[10px] font-bold uppercase text-white/70 hover:border-white hover:text-white"
              >
                {copied ? (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5" />
                    Challenge link copied!
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                    Copy challenge link
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          <>
            <h1 className="mb-4 font-display text-[clamp(2rem,6vw,3.5rem)] font-extrabold leading-[1.02] tracking-tight break-words">
              Can you beat <ProfileAnchor username={hero.username} />?
            </h1>

            <p className="mx-auto mb-8 max-w-md text-sm text-white/60 sm:text-base">
              Type your GitHub username. We put your 2026 next to{' '}
              <ProfileAnchor username={hero.username} />
              &apos;s and clash in the arena.
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault()
                if (friendInput.trim()) onCompare(friendInput.trim())
              }}
              className="mb-10 flex flex-col items-stretch rounded-3xl border border-white/15 bg-white/[0.04] p-1.5 sm:flex-row sm:items-center sm:rounded-full"
            >
              <div className="flex flex-1 items-center py-2.5 pl-4 pr-2 sm:py-0">
                <span className="mr-1 font-mono text-sm font-bold text-white/35">
                  @
                </span>
                <input
                  type="text"
                  value={friendInput}
                  onChange={(event) => setFriendInput(event.target.value)}
                  placeholder="your-username"
                  className="w-full bg-transparent font-mono text-sm text-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loadingFriend || !friendInput.trim()}
                className="shrink-0 rounded-2xl bg-[#ccff33] px-7 py-3 font-mono text-xs font-bold uppercase text-[#09090b] hover:bg-[#d9ff66] disabled:opacity-50 sm:rounded-full"
              >
                {loadingFriend ? 'Summoning…' : 'Compare'}
              </button>
            </form>

            {compareError && (
              <div className="mb-8 rounded-2xl border border-red-500/40 bg-red-950/40 p-3 font-mono text-xs font-bold text-red-300">
                {compareError}
              </div>
            )}

            <div className="mb-3 font-mono text-[10px] font-bold uppercase tracking-widest text-white/45">
              THE STATS TO BEAT
            </div>
            <div className="mb-10 grid grid-cols-2 sm:grid-cols-4">
              {[
                { label: 'COMMITS', value: hero.commits_2026.toLocaleString() },
                { label: 'RPG LEVEL', value: `LVL ${hero.level}` },
                { label: 'ATTACK', value: String(hero.attack) },
                { label: 'XP POWER', value: hero.xp.toLocaleString() },
              ].map((stat) => (
                <div key={stat.label} className="p-1">
                  <div className="h-full rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                    <div className="mb-1 font-mono text-[9px] font-bold uppercase text-white/45">
                      {stat.label}
                    </div>
                    <div className="font-display text-lg font-extrabold text-[#ccff33]">
                      {stat.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <p className="mb-3 text-xs text-white/50">
          Is this you? Send the link to a friend.
        </p>

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => void copyChallengeLink()}
            className="mb-5 inline-flex items-center justify-center rounded-full bg-[#ccff33] px-6 py-3 font-mono text-xs font-bold uppercase text-[#09090b] hover:bg-[#d9ff66]"
          >
            {copied ? (
              <>
                <Check className="mr-1.5 h-3.5 w-3.5" />
                Challenge link copied!
              </>
            ) : (
              <>
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                Copy challenge link
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center font-mono text-xs text-white/50 hover:text-white"
          >
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            ← Back
          </button>
        </div>
      </div>
    </div>
  )
}
