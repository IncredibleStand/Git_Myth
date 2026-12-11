import { useEffect, useState } from 'react'
import { Terminal } from 'lucide-react'

const STAGES = [
  '[1/3] Fetching 2026 GitHub commits & repos...',
  '[2/3] Routing stats through Gemini 3.8 Flash via Netlify AI Gateway...',
  '[3/3] Forging RPG Saga & Roast via Claude Sonnet 5.5 + saving to Postgres...',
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
    <section className="border-2 border-[#09090b] bg-[#09090b] text-white p-6 brutal-shadow mb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center font-mono text-xs font-bold uppercase">
          <Terminal className="w-4 h-4 mr-2" />
          Summoning Ritual: @{username}
        </div>
        <span className="font-mono text-xs">{progress}%</span>
      </div>

      <div className="w-full h-3 bg-zinc-900 border-2 border-white overflow-hidden mb-4">
        <div
          className="h-full bg-white transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="space-y-2 font-mono text-xs">
        {STAGES.map((label, idx) => {
          const active = idx === stageIndex
          const done = idx < stageIndex
          return (
            <div
              key={label}
              className={
                done
                  ? 'text-zinc-400'
                  : active
                    ? 'text-white font-bold'
                    : 'text-zinc-600'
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
