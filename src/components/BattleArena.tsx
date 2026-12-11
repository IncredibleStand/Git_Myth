import { useEffect, useState } from 'react'
import { ArrowLeftRight, Crown, RefreshCw, Sword } from 'lucide-react'
import type { BattleRecord, BattleResponse } from '../types'

interface BattleArenaProps {
  challengerInput: string
  opponentInput: string
  onChallengerChange: (val: string) => void
  onOpponentChange: (val: string) => void
  onRunBattle: (c: string, o: string) => Promise<void>
  loadingBattle: boolean
  battleError: string | null
  battleResult: BattleResponse | null
  recentBattles: BattleRecord[]
  totalBattles: number
}

export function BattleArena({
  challengerInput,
  opponentInput,
  onChallengerChange,
  onOpponentChange,
  onRunBattle,
  loadingBattle,
  battleError,
  battleResult,
  recentBattles,
  totalBattles,
}: BattleArenaProps) {
  const [roundTick, setRoundTick] = useState(3)

  useEffect(() => {
    if (!battleResult) return
    setRoundTick(0)
    const t1 = setTimeout(() => setRoundTick(1), 450)
    const t2 = setTimeout(() => setRoundTick(2), 1000)
    const t3 = setTimeout(() => setRoundTick(3), 1600)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [battleResult])

  const challengerWon =
    battleResult?.outcome.winner === battleResult?.challenger.username

  const challengerHpPct =
    roundTick === 0
      ? 100
      : roundTick === 1
        ? 72
        : roundTick === 2
          ? challengerWon
            ? 48
            : 26
          : challengerWon
            ? Math.max(18, Math.min(100, battleResult?.outcome.challenger_hp_left ?? 35))
            : 0

  const opponentHpPct =
    roundTick === 0
      ? 100
      : roundTick === 1
        ? 68
        : roundTick === 2
          ? !challengerWon
            ? 46
            : 24
          : !challengerWon
            ? Math.max(18, Math.min(100, battleResult?.outcome.opponent_hp_left ?? 35))
            : 0

  return (
    <div className="rounded-3xl border border-zinc-800 bg-[#141418] text-white p-6 sm:p-7 h-full">
      <div className="flex flex-wrap items-center justify-between mb-5">
        <h2 className="text-lg font-bold uppercase flex items-center mr-2 mb-2 sm:mb-0">
          <Sword className="w-5 h-5 mr-2 text-[#ccff33]" />
          Head-to-Head Arena
        </h2>
        <button
          type="button"
          onClick={() => void onRunBattle('biilmann', 'wadewegner')}
          disabled={loadingBattle}
          className="px-3 py-1.5 rounded-full border border-zinc-700 bg-zinc-900 hover:border-[#ccff33] text-zinc-200 font-mono text-[11px] font-bold uppercase cursor-pointer"
        >
          @biilmann vs @wadewegner
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          void onRunBattle(challengerInput, opponentInput)
        }}
        className="mb-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 mb-3">
          <div className="mb-2 sm:mb-0 sm:mr-2">
            <label className="block font-mono text-[11px] font-bold uppercase text-zinc-400 mb-1">
              Challenger
            </label>
            <input
              type="text"
              value={challengerInput}
              onChange={(e) => onChallengerChange(e.target.value)}
              placeholder="biilmann"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-zinc-700 bg-zinc-900 text-white font-mono text-xs focus:outline-none focus:border-[#ccff33]"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase text-zinc-400 mb-1">
              Opponent
            </label>
            <input
              type="text"
              value={opponentInput}
              onChange={(e) => onOpponentChange(e.target.value)}
              placeholder="wadewegner"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-zinc-700 bg-zinc-900 text-white font-mono text-xs focus:outline-none focus:border-[#ccff33]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loadingBattle}
          className="w-full py-3 rounded-full bg-[#ccff33] text-[#09090b] font-mono text-xs font-bold uppercase hover:bg-[#d9ff66] disabled:opacity-50 cursor-pointer flex items-center justify-center"
        >
          {loadingBattle ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 mr-2 animate-spin" />
              Summoning Combatants...
            </>
          ) : (
            <>
              <Sword className="w-3.5 h-3.5 mr-2" />
              Start Battle
            </>
          )}
        </button>
      </form>

      {battleError && (
        <div className="p-3 rounded-2xl border border-red-500/40 bg-red-950/40 font-mono text-xs font-bold text-red-300 mb-4">
          {battleError}
        </div>
      )}

      {battleResult && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 mb-4">
          {/* VS Hero Face-Off */}
          <div className="grid grid-cols-1 sm:grid-cols-2 mb-4">
            <div className="p-3 rounded-2xl border border-zinc-800 bg-[#141418] mb-2 sm:mb-0 sm:mr-2">
              <div className="flex items-center mb-2">
                <img
                  src={battleResult.challenger.avatar_url}
                  alt={battleResult.challenger.username}
                  className="w-10 h-10 rounded-xl border border-zinc-700 mr-2.5"
                />
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold truncate">
                    @{battleResult.challenger.username}
                  </div>
                  <div className="font-mono text-[10px] text-zinc-400 truncate">
                    {battleResult.challenger.hero_class} • Lvl{' '}
                    {battleResult.challenger.level}
                  </div>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#ccff33] transition-all duration-500"
                  style={{ width: `${challengerHpPct}%` }}
                />
              </div>
            </div>

            <div className="p-3 rounded-2xl border border-zinc-800 bg-[#141418]">
              <div className="flex items-center mb-2">
                <img
                  src={battleResult.opponent.avatar_url}
                  alt={battleResult.opponent.username}
                  className="w-10 h-10 rounded-xl border border-zinc-700 mr-2.5"
                />
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold truncate">
                    @{battleResult.opponent.username}
                  </div>
                  <div className="font-mono text-[10px] text-zinc-400 truncate">
                    {battleResult.opponent.hero_class} • Lvl{' '}
                    {battleResult.opponent.level}
                  </div>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#ccff33] transition-all duration-500"
                  style={{ width: `${opponentHpPct}%` }}
                />
              </div>
            </div>
          </div>

          {roundTick < 3 ? (
            <div className="p-3 rounded-2xl bg-[#ccff33] text-[#09090b] font-mono text-xs font-bold text-center uppercase">
              Round {roundTick + 1} / 3 — Trading Commits...
            </div>
          ) : (
            <div>
              <div className="p-3 rounded-2xl bg-[#ccff33] text-[#09090b] flex flex-wrap items-center justify-between mb-3">
                <span className="font-mono text-xs font-bold uppercase flex items-center">
                  <Crown className="w-4 h-4 mr-1.5" />
                  Winner: @{battleResult.outcome.winner}
                </span>
                <span className="font-mono text-[11px] font-bold">
                  +150 XP • {battleResult.outcome.rounds} Rounds
                </span>
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed mb-3">
                {battleResult.commentary}
              </p>
              <button
                type="button"
                onClick={() =>
                  void onRunBattle(
                    battleResult.opponent.username,
                    battleResult.challenger.username
                  )
                }
                disabled={loadingBattle}
                className="px-3.5 py-1.5 rounded-full border border-zinc-700 bg-zinc-900 hover:border-white text-white font-mono text-xs font-bold uppercase flex items-center cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 mr-1.5" />
                Rematch / Swap Sides
              </button>
            </div>
          )}
        </div>
      )}

      {/* Live Battle Log */}
      {recentBattles.length > 0 && (
        <div className="mt-6 pt-4 border-t border-zinc-800">
          <h3 className="font-mono text-xs font-bold uppercase text-zinc-400 mb-3">
            Live Battle Log ({totalBattles})
          </h3>
          <div className="space-y-2">
            {recentBattles.slice(0, 5).map((b) => {
              const loser =
                b.winner === b.challenger ? b.opponent : b.challenger
              return (
                <div
                  key={b.id}
                  className="p-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/60 text-xs flex items-center justify-between"
                >
                  <span className="font-mono truncate mr-2 text-zinc-200">
                    <strong>@{b.winner}</strong> defeated{' '}
                    <strong>@{loser}</strong>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#ccff33] text-[#09090b] font-mono text-[10px] font-bold uppercase shrink-0">
                    WIN
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
