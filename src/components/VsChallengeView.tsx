import { useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, Check, Copy, Crown } from 'lucide-react'
import type { Hero } from '../types'

interface VsChallengeViewProps {
  hero: Hero
  onCompare: (friendUsername: string) => void
  onBackHome: () => void
  friend?: Hero | null
  loadingFriend?: boolean
  compareError?: string | null
  compareErrorHelp?: ReactNode
  onCompareIn3D?: () => void
  onCompareAnother?: () => void
}

function ProfileAnchor({ username }: { username: string }) {
  return (
    <a
      href={`https://github.com/${username}`}
      target="_blank"
      rel="noopener noreferrer"
      className="underline decoration-[#00FF00]/50 underline-offset-4 hover:text-[#00FF00]"
    >
      @{username}
    </a>
  )
}

export function VsChallengeView({
  hero,
  onCompare,
  onBackHome,
  friend = null,
  loadingFriend = false,
  compareError = null,
  compareErrorHelp = null,
  onCompareIn3D,
  onCompareAnother,
}: VsChallengeViewProps) {
  const [friendInput, setFriendInput] = useState('')
  const [copied, setCopied] = useState(false)

  const copyChallengeLink = async () => {
    const url = `https://gitmyth.netlify.app/vs/${hero.username}`
    await navigator.clipboard.writeText(
      `Think you out-shipped me in 2026? Challenge me on GitMyth: ${url}`
    )
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const metrics = friend
    ? [
        { label: 'COMMITS', a: hero.commits_2026, b: friend.commits_2026 },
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
        { label: 'STARS', a: hero.stars ?? 0, b: friend.stars ?? 0 },
      ]
    : []

  const winsA = metrics.filter((metric) => metric.a > metric.b).length
  const winsB = metrics.filter((metric) => metric.b > metric.a).length
  const winner = friend && winsB > winsA ? friend : hero
  const score = friend
    ? `${Math.max(winsA, winsB)}–${Math.min(winsA, winsB)}`
    : ''

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070709] px-4 py-10 text-[#fafafa] sm:py-12">
      <div className="w-full max-w-xl text-center">
        <div className="mb-8 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-200">
          HEAD TO HEAD • 2026
        </div>

        <div className="mb-7 flex items-start justify-center">
          <div className="relative w-24 sm:w-28">
            {friend && winner.username === hero.username && (
              <div className="absolute -top-4 left-1/2 z-10 flex -translate-x-1/2 items-center rounded-full bg-[#00FF00] px-2.5 py-1 font-mono text-[8px] font-black uppercase text-[#09090b]">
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
                draggable={false}
                src={hero.avatar_url}
                alt={hero.username}
                className="h-24 w-24 rounded-3xl border-2 border-[#00FF00] object-cover sm:h-28 sm:w-28"
              />
            </a>
            <div className="mt-2 truncate text-center font-mono text-[9px] font-bold text-zinc-200">
              @{hero.username}
            </div>
          </div>

          <div className="mx-4 mt-8 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ff3898] font-mono text-xs font-black text-[#09090b]">
            VS
          </div>

          <div className="relative w-24 sm:w-28">
            {friend && winner.username === friend.username && (
              <div className="absolute -top-4 left-1/2 z-10 flex -translate-x-1/2 items-center rounded-full bg-[#00FF00] px-2.5 py-1 font-mono text-[8px] font-black uppercase text-[#09090b]">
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
                  draggable={false}
                  src={friend.avatar_url}
                  alt={friend.username}
                  className="h-24 w-24 rounded-3xl border-2 border-[#ff3898] object-cover sm:h-28 sm:w-28"
                />
              </a>
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-dashed border-zinc-300 bg-white/[0.04] font-display text-2xl font-black text-zinc-300 sm:h-28 sm:w-28">
                ?
              </div>
            )}
            <div className="mt-2 truncate text-center font-mono text-[9px] font-bold text-zinc-200">
              {friend ? `@${friend.username}` : 'mystery challenger'}
            </div>
          </div>
        </div>

        {friend ? (
          <>
            <h1 className="mb-3 font-display text-[clamp(2rem,6vw,3.5rem)] font-extrabold leading-[1.02] tracking-tight">
              @{winner.username}{' '}
              <span className="text-[#00FF00]">takes it</span>
            </h1>
            <div className="mb-2 inline-flex items-center rounded-full border border-[#00FF00]/40 bg-[#00FF00]/10 px-3.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#00FF00]">
              {score} on the four that count
            </div>

            <div className="mt-10 border-t border-white/15 pt-8 text-left">
              <div className="mb-6 text-center font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-200">
                The Scoreboard
              </div>

              {metrics.map((metric) => {
                const total = Math.max(1, metric.a + metric.b)
                const shareA = (metric.a / total) * 100
                const aWins = metric.a >= metric.b
                return (
                  <div key={metric.label} className="mb-6 last:mb-0">
                    <div className="mb-2 flex items-end justify-between">
                      <span
                        className={`font-['Space_Grotesk'] text-xl font-bold tabular-nums sm:text-3xl ${
                          aWins ? 'text-[#00FF00]' : 'text-zinc-300'
                        }`}
                      >
                        {metric.a.toLocaleString()}
                      </span>
                      <span className="min-w-0 pb-1 text-center font-mono text-[9px] uppercase tracking-[0.15em] text-zinc-200 sm:text-xs sm:tracking-widest">
                        {metric.label}
                      </span>
                      <span
                        className={`font-['Space_Grotesk'] text-xl font-bold tabular-nums sm:text-3xl ${
                          !aWins ? 'text-[#00FF00]' : 'text-zinc-300'
                        }`}
                      >
                        {metric.b.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="mr-0.5 h-full rounded-full"
                        style={{
                          width: `${shareA}%`,
                          backgroundColor: aWins ? '#00FF00' : '#3f3f46',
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

              <div className="mt-6 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between py-1.5">
                  <span className="w-[38%] text-left font-['Space_Grotesk'] text-base font-semibold text-white sm:text-lg">
                    {hero.best_month ?? 'August'}
                  </span>
                  <span className="w-[24%] text-center font-mono text-[9px] uppercase tracking-widest text-zinc-300">
                    Busiest month
                  </span>
                  <span className="w-[38%] text-right font-['Space_Grotesk'] text-base font-semibold text-white sm:text-lg">
                    {friend.best_month ?? 'August'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="w-[38%] text-left font-['Space_Grotesk'] text-base font-semibold text-white sm:text-lg">
                    {hero.top_language}
                  </span>
                  <span className="w-[24%] text-center font-mono text-[9px] uppercase tracking-widest text-zinc-300">
                    Top language
                  </span>
                  <span className="w-[38%] text-right font-['Space_Grotesk'] text-base font-semibold text-white sm:text-lg">
                    {friend.top_language}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center">
              <button
                type="button"
                onClick={onCompareIn3D}
                className="mb-3 mr-2 rounded-full bg-[#00FF00] px-6 py-3 font-mono text-xs font-bold uppercase text-black transition-transform hover:scale-[1.03] hover:bg-[#66ff66]"
              >
                ✦ Compare in 3D Realm
              </button>
              <button
                type="button"
                onClick={() => void copyChallengeLink()}
                className="mb-3 inline-flex items-center rounded-full border border-[#00FF00]/40 px-5 py-3 font-mono text-[10px] font-bold uppercase text-[#00FF00] hover:bg-[#00FF00] hover:text-black"
              >
                {copied ? (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5" />
                    Link copied!
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                    Copy challenge link
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onCompareAnother}
              className="mx-auto mt-1 block font-mono text-[10px] uppercase text-zinc-300 underline decoration-dotted underline-offset-4 hover:text-white"
            >
              Compare another friend
            </button>
          </>
        ) : (
          <>
            <h1 className="mb-4 font-display text-[clamp(2rem,6vw,3.5rem)] font-extrabold leading-[1.02] tracking-tight break-words">
              Can you beat <ProfileAnchor username={hero.username} />?
            </h1>

            <p className="mx-auto mb-8 max-w-md text-sm text-zinc-200 sm:text-base">
              Type your GitHub username. We put your 2026 next to{' '}
              <ProfileAnchor username={hero.username} />
              &apos;s and compare every climb.
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault()
                if (friendInput.trim()) onCompare(friendInput.trim())
              }}
              className="mb-10 flex flex-col items-stretch rounded-3xl border border-white/15 bg-white/[0.04] p-1.5 sm:flex-row sm:items-center sm:rounded-full"
            >
              <div className="flex flex-1 items-center py-2.5 pl-4 pr-2 sm:py-0">
                <span className="mr-1 font-mono text-sm font-bold text-zinc-300">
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
                className="max-w-full shrink-0 truncate rounded-2xl bg-[#00FF00] px-7 py-3 font-mono text-xs font-bold uppercase text-black hover:bg-[#66ff66] disabled:pointer-events-none disabled:opacity-50 sm:rounded-full"
              >
                {loadingFriend
                  ? `Forging @${friendInput.trim().replace(/^@+/, '').toLowerCase()}…`
                  : 'Compare'}
              </button>
            </form>

            {compareError && (
              <div className="relative mx-auto mb-8 w-full max-w-lg rounded-2xl border border-red-500/40 bg-red-950/40 p-3 font-mono text-xs font-bold text-red-300">
                {compareError}
                {compareErrorHelp}
              </div>
            )}

            <div className="mb-3 text-center font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-200">
              THE STATS TO BEAT
            </div>
            <div className="mb-10 grid grid-cols-2 sm:grid-cols-4">
              {[
                { label: 'COMMITS', value: hero.commits_2026.toLocaleString() },
                { label: 'RPG LEVEL', value: `LVL ${hero.level}` },
                { label: 'ATTACK', value: String(hero.attack) },
                { label: 'XP POWER', value: hero.xp.toLocaleString() },
              ].map((stat) => (
                <div key={stat.label} className="min-w-0 p-1">
                  <div className="h-full min-w-0 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                    <div className="mb-1 font-mono text-[9px] font-bold uppercase text-zinc-200">
                      {stat.label}
                    </div>
                    <div className="w-full font-['Space_Grotesk'] text-lg font-bold tabular-nums text-[#00FF00] sm:text-xl">
                      {stat.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <p className="mb-3 text-xs text-zinc-200">
              Is this you? Send the link to a friend.
            </p>

            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => void copyChallengeLink()}
                className="mb-5 inline-flex items-center justify-center rounded-full bg-[#00FF00] px-6 py-3 font-mono text-xs font-bold uppercase text-black hover:bg-[#66ff66]"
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
                className="flex items-center font-mono text-xs text-zinc-200 hover:text-white"
              >
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                Back
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
