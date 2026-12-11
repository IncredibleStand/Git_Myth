import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'

const STAGES = [
  'Reading your GitHub chronicle…',
  'Forging your RPG class & signature weapon…',
  'Inscribing your 2026 saga…',
]

export function SummoningRitual({ username }: { username: string }) {
  const [stageIndex, setStageIndex] = useState(0)

  useEffect(() => {
    const t1 = setTimeout(() => setStageIndex(1), 1100)
    const t2 = setTimeout(() => setStageIndex(2), 2500)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [username])

  const progress = stageIndex === 0 ? 33 : stageIndex === 1 ? 68 : 94

  return (
    <section className="mb-8 rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-white sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex min-w-0 items-center font-mono text-[10px] font-bold uppercase tracking-wider sm:text-xs">
          <Sparkles className="mr-2 h-4 w-4 shrink-0 text-[var(--accent)]" />
          <span className="truncate">Summoning @{username}</span>
        </div>
        <span className="ml-2 shrink-0 font-mono text-xs text-[var(--accent)]">{progress}%</span>
      </div>

      <div className="mb-4 h-3 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-[var(--accent)] transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="space-y-2 font-mono text-[10px] sm:text-xs">
        {STAGES.map((label, idx) => {
          const active = idx === stageIndex
          const done = idx < stageIndex
          return (
            <div
              key={label}
              className={
                done
                  ? 'text-white/40'
                  : active
                    ? 'font-bold text-white'
                    : 'text-white/25'
              }
            >
              {done ? '✓ ' : active ? '▸ ' : '  '}
              {label}
            </div>
          )
        })}
      </div>
    </section>
  )
}
