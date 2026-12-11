import { useState } from 'react'
import { Check, Copy, ArrowLeft } from 'lucide-react'
import type { Hero } from '../types'

interface VsChallengeViewProps {
  hero: Hero
  loadingBattle: boolean
  onCompare: (friendUsername: string) => void
  onBackHome: () => void
}

export function VsChallengeView({
  hero,
  loadingBattle,
  onCompare,
  onBackHome,
}: VsChallengeViewProps) {
  const [friendInput, setFriendInput] = useState('')
  const [copied, setCopied] = useState(false)

  const copyChallengeLink = async () => {
    const url = `https://commit-quest.netlify.app/vs/${hero.username}`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen bg-[#070709] text-[#fafafa] flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-xl w-full text-center">
        {/* Head to Head Avatars */}
        <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-white/50 mb-5">
          HEAD TO HEAD • 2026
        </div>

        <div className="flex items-center justify-center mb-7">
          <img
            src={hero.avatar_url}
            alt={hero.username}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-[#ccff33] object-cover"
          />
          <div className="w-10 h-10 rounded-full bg-[#ccff33] text-[#09090b] font-mono text-xs font-black flex items-center justify-center mx-4 shrink-0">
            VS
          </div>
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-dashed border-white/30 bg-white/[0.04] flex items-center justify-center font-display text-2xl font-black text-white/40">
            ?
          </div>
        </div>

        {/* Headline & Subcopy */}
        <h1 className="font-display text-[clamp(2rem,6vw,3.5rem)] font-extrabold tracking-tight leading-[1.02] mb-4 break-words">
          Can you beat @{hero.username}?
        </h1>

        <p className="text-sm sm:text-base text-white/60 max-w-md mx-auto mb-8">
          Type your GitHub username. We put your 2026 next to @{hero.username}
          &apos;s and clash in the arena.
        </p>

        {/* Pill Input + Compare */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (friendInput.trim()) {
              onCompare(friendInput.trim())
            }
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center p-1.5 rounded-3xl sm:rounded-full border border-white/15 bg-white/[0.04] mb-10"
        >
          <div className="flex items-center flex-1 pl-4 pr-2 py-2.5 sm:py-0">
            <span className="font-mono text-sm font-bold text-white/35 mr-1">
              @
            </span>
            <input
              type="text"
              value={friendInput}
              onChange={(e) => setFriendInput(e.target.value)}
              placeholder="your-username"
              className="w-full bg-transparent font-mono text-sm text-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loadingBattle || !friendInput.trim()}
            className="px-7 py-3 rounded-2xl sm:rounded-full bg-[#ccff33] text-[#09090b] font-mono text-xs font-bold uppercase hover:bg-[#d9ff66] disabled:opacity-50 cursor-pointer shrink-0"
          >
            {loadingBattle ? 'Summoning...' : 'Compare'}
          </button>
        </form>

        {/* Stats to Beat */}
        <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/45 mb-3">
          THE STATS TO BEAT
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 mb-10">
          {[
            { label: 'COMMITS', value: hero.commits_2026.toLocaleString() },
            { label: 'RPG LEVEL', value: `LVL ${hero.level}` },
            { label: 'ATTACK', value: String(hero.attack) },
            { label: 'XP POWER', value: hero.xp.toLocaleString() },
          ].map((stat, i) => (
            <div
              key={stat.label}
              className={`rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 mb-2 sm:mb-0 ${
                i < 3 ? 'sm:mr-2' : ''
              } ${i % 2 === 0 ? 'mr-2 sm:mr-2' : ''}`}
            >
              <div className="font-mono text-[9px] font-bold uppercase text-white/45 mb-1">
                {stat.label}
              </div>
              <div className="font-display text-lg font-extrabold text-[#ccff33]">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Footer Challenge Link */}
        <p className="text-xs text-white/50 mb-3">
          Is this you? Send the link to a friend.
        </p>

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => void copyChallengeLink()}
            className="px-6 py-3 rounded-full bg-[#ccff33] text-[#09090b] font-mono text-xs font-bold uppercase flex items-center justify-center hover:bg-[#d9ff66] cursor-pointer mb-5"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 mr-1.5" />
                Challenge link copied!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 mr-1.5" />
                Copy challenge link
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="font-mono text-xs text-white/50 hover:text-white flex items-center cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            Back to home
          </button>
        </div>
      </div>
    </div>
  )
}
