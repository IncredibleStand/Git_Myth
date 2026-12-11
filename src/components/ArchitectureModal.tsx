import { ArrowRight, Code2, Database, Sparkles, X } from 'lucide-react'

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

interface ArchitectureModalProps {
  onClose: () => void
  dataSource: string | null
  latencyMs: number | null
}

export function ArchitectureModal({
  onClose,
  dataSource,
  latencyMs,
}: ArchitectureModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border-2 border-[#09090b] brutal-shadow-lg max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-[#09090b]">
          <h3 className="font-bold text-lg uppercase flex items-center">
            <Code2 className="w-5 h-5 mr-2" />
            Under the Hood: Architecture
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 border-2 border-[#09090b] hover:bg-[#09090b] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          {/* Live Session Telemetry */}
          <div className="p-3 border-2 border-[#09090b] bg-[#09090b] text-white">
            <div className="font-mono text-xs font-bold uppercase mb-2">
              Live Session Telemetry
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 font-mono text-xs">
              <div className="mb-2 sm:mb-0">
                <span className="text-zinc-400 block text-[10px]">SOURCE</span>
                <span>
                  {dataSource === 'netlify-database-cache'
                    ? 'Netlify DB Cache (<100ms)'
                    : dataSource === 'local-dev-fallback'
                      ? 'Local Dev Fallback'
                      : 'Netlify AI Gateway Live'}
                </span>
              </div>
              <div className="mb-2 sm:mb-0">
                <span className="text-zinc-400 block text-[10px]">LATENCY</span>
                <span>{latencyMs !== null ? `${latencyMs} ms` : '—'}</span>
              </div>
              <div>
                <span className="text-zinc-400 block text-[10px]">MODELS</span>
                <span>gemini-3.8-flash + claude-sonnet-5-5</span>
              </div>
            </div>
          </div>

          {/* Visual Request Pipeline */}
          <div className="p-3 border-2 border-[#09090b] bg-[#fafafa]">
            <div className="font-mono text-xs font-bold uppercase mb-3">
              Request Pipeline
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between font-mono text-[11px] font-bold">
              <div className="p-2 border-2 border-[#09090b] bg-white mb-2 sm:mb-0">
                1. GitHub REST API
              </div>
              <ArrowRight className="w-4 h-4 hidden sm:block mx-1 shrink-0" />
              <div className="p-2 border-2 border-[#09090b] bg-white mb-2 sm:mb-0 flex items-center">
                <Sparkles className="w-3.5 h-3.5 mr-1 shrink-0" />
                2. Parallel AI Gateway
              </div>
              <ArrowRight className="w-4 h-4 hidden sm:block mx-1 shrink-0" />
              <div className="p-2 border-2 border-[#09090b] bg-white flex items-center">
                <Database className="w-3.5 h-3.5 mr-1 shrink-0" />
                3. Netlify DB (Postgres)
              </div>
            </div>
          </div>

          {/* SQL Schema */}
          <div className="p-3 border-2 border-[#09090b] bg-[#fafafa]">
            <div className="font-mono text-xs font-bold uppercase mb-2">
              Netlify Database (Neon-backed Postgres) Schema
            </div>
            <pre className="p-3 bg-[#09090b] text-white font-mono text-[11px] overflow-x-auto">
              {SQL_SCHEMA}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
