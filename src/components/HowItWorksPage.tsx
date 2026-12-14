interface HowItWorksPageProps {
  onBack: () => void
  onTryIt: () => void
}

const STEPS = [
  {
    number: '01',
    title: 'Enter Any Handle',
    copy: 'We read real 2026 contribution telemetry, streaks, repositories, and primary language from public GitHub data.',
  },
  {
    number: '02',
    title: 'Deterministic RPG Synthesis',
    copy: 'Real coding output maps into XP, Level (1–99), combat attributes, a class archetype, and AI-forged lore.',
  },
  {
    number: '03',
    title: 'Share, Duel & Explore in 3D',
    copy: 'Export social cards, challenge a friend side-by-side, or orbit a 365-day 3D contribution terrain.',
  },
]

const FEATURES = [
  {
    number: '1',
    title: '8-Slide Interactive Story Deck',
    copy: 'Swipeable, auto-advancing chapters covering 2026 commit totals, longest streak, peak shipping month, primary language mastery, combat attributes, signature weapon, and the 2027 prophecy.',
  },
  {
    number: '2',
    title: '3D Quest Realm & Terrain Duel',
    copy: 'A 365-day contribution landscape where every real day rises in 3D space, with a JAN–DEC scrubber and a VS FRIEND mode that places two developers’ terrains in parallel.',
  },
  {
    number: '3',
    title: 'Head-to-Head VS Arena',
    copy: 'Compare two developers across four core pillars: Commits, Longest Streak, Active Days, and Stars, with transparent category scoring and shareable challenge links.',
  },
  {
    number: '4',
    title: 'Collectible Cards & Social Previews',
    copy: 'Download a high-resolution collectible card in multiple styles, or share a live link whose 1200×630 preview is tailored to your handle.',
  },
  {
    number: '5',
    title: 'Live 2026 Hall of Fame',
    copy: 'A persistent leaderboard ranks every unwrapped developer automatically by total 2026 XP, updating the moment a new legend is forged.',
  },
]

const ATTRIBUTES = [
  { label: 'ATTACK', copy: 'Scaled from total 2026 commit volume' },
  {
    label: 'DEFENSE',
    copy: 'Weighted blend of 2026 active days and longest streak',
  },
  { label: 'SPEED', copy: 'Derived from average commits per active coding day' },
]

const ARCHITECTURE = [
  {
    title: 'Netlify Database',
    copy: 'Postgres-backed profiles, instant repeat lookups, and live Top-XP Hall of Fame rankings',
  },
  {
    title: 'Netlify Functions',
    copy: 'Serverless telemetry synthesis, deterministic fallback protection, and dynamic PNG card rendering',
  },
  {
    title: 'Netlify AI Gateway',
    copy: 'Generates custom RPG class titles, developer roasts, and 2027 prophecies',
  },
  {
    title: 'Netlify Edge Functions',
    copy: 'Injects per-user dynamic Open Graph tags at the edge for rich link previews across X, WhatsApp, and Discord',
  },
]

const cardClass =
  "bg-[#0B0B10]/85 backdrop-blur-md border border-white/[0.08] hover:border-[#00FF00]/40 rounded-3xl p-7 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.55)] transition-all duration-300"

export function HowItWorksPage({ onBack, onTryIt }: HowItWorksPageProps) {
  return (
    <div className="relative min-h-screen font-inter text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(0,255,0,0.09),transparent_60%)]" />

      <div className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#070709]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-8">
          <button
            type="button"
            onClick={onBack}
            className="rounded-full border border-white/15 bg-white/[0.03] px-4 py-2 font-inter text-xs font-semibold uppercase tracking-wider text-zinc-300 transition hover:border-white/35 hover:text-white"
          >
            Back Home
          </button>
          <button
            type="button"
            onClick={onTryIt}
            className="rounded-full bg-[#00FF00] px-5 py-2 font-inter text-xs font-bold uppercase tracking-wider text-[#070709] shadow-[0_0_24px_rgba(0,255,0,0.35)] transition hover:brightness-110"
          >
            Unwrap now
          </button>
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-24 pt-14 sm:px-8 sm:pt-20">
        {/* Hero */}
        <section className="mb-16">
          <div className="inline-flex items-center rounded-full border border-[#00FF00]/25 bg-[#00FF00]/10 px-3.5 py-1.5 font-inter text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00FF00]">
            How GitMyth Works
          </div>
          <h1 className="mt-6 max-w-4xl font-inter text-4xl font-extrabold leading-[1.04] tracking-[-0.035em] text-white sm:text-6xl">
            From Raw 2026 Commits to Developer Mythology
          </h1>
          <p className="mt-5 max-w-2xl font-inter text-base leading-relaxed text-zinc-400 sm:text-lg">
            GitMyth turns any public GitHub profile into an interactive
            8-slide RPG story, collectible trading card, head-to-head
            developer duel, and explorable 3D contribution terrain. No login,
            no OAuth, no setup.
          </p>
        </section>

        {/* Steps */}
        <section className="mb-16">
          <div className="grid grid-cols-1 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.number}
                className={`${cardClass} mb-4 md:mb-0 md:mr-4 md:last:mr-0`}
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#00FF00] text-sm font-extrabold text-[#070709]">
                  {step.number}
                </div>
                <h2 className="text-lg font-bold leading-tight text-white">
                  {step.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {step.copy}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Feature bento */}
        <section className="mb-16">
          <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Every Surface, Explained
          </h2>
          <p className="mb-7 max-w-2xl text-base text-zinc-400">
            Five ways to experience a year of code
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2">
            {FEATURES.map((feature, index) => (
              <div
                key={feature.number}
                className={`${cardClass} mb-4 md:mr-4 md:last:mr-0 ${index === FEATURES.length - 1 ? 'md:col-span-2' : ''
                  }`}
              >
                <div className="mb-3 flex items-center">
                  <span className="mr-3 flex h-8 w-8 items-center justify-center rounded-full border border-[#00FF00]/50 text-xs font-bold text-[#00FF00]">
                    {feature.number}
                  </span>
                  <h3 className="text-base font-bold leading-tight text-white">
                    {feature.title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-zinc-400">
                  {feature.copy}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Math bento */}
        <section className="mb-16">
          <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Transparent RPG Math
          </h2>
          <p className="mb-7 max-w-2xl text-base text-zinc-400">
            Every number is deterministic and verifiable on sight
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-3">
            <div className={`${cardClass} mb-4 lg:mb-0 lg:mr-4`}>
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#00FF00]">
                XP Formula
              </div>
              <div className="mt-3 space-y-1 font-inter text-sm font-semibold leading-relaxed text-white">
                <div>(2026 Commits × 10)</div>
                <div>+ (Active Days × 25)</div>
                <div>+ (Longest Streak × 50)</div>
                <div>+ (Stars × 5)</div>
              </div>
              <div className="mt-3 text-xs text-zinc-400">Minimum 100 XP</div>
            </div>

            <div className={`${cardClass} mb-4 lg:mb-0 lg:mr-4`}>
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#00FF00]">
                Level Curve
              </div>
              <div className="mt-3 text-2xl font-extrabold text-white">
                ⌊ √XP ÷ 6 ⌋
              </div>
              <div className="mt-2 text-xs leading-relaxed text-zinc-400">
                Hero Level from 1 to 99, capped at LVL 99
              </div>
            </div>

            <div className={`${cardClass} mb-4 lg:mb-0`}>
              <div className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#00FF00]">
                Combat Attributes
              </div>
              <div className="space-y-3">
                {ATTRIBUTES.map((attribute) => (
                  <div key={attribute.label}>
                    <div className="text-xs font-bold uppercase tracking-wider text-white">
                      {attribute.label}
                    </div>
                    <div className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                      {attribute.copy}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Architecture */}
        <section className="mb-16">
          <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Netlify Primitives Spotlight
          </h2>
          <p className="mb-7 max-w-2xl text-base text-zinc-400">
            Built end-to-end on Netlify
          </p>
          <div className="flex w-full flex-wrap">
            {ARCHITECTURE.map((item) => (
              <div
                key={item.title}
                className={`${cardClass} mb-4 w-full sm:w-[calc(50%-0.5rem)] sm:mr-4 sm:[&:nth-child(2n)]:mr-0 lg:mb-0 lg:w-[calc(25%-0.75rem)] lg:mr-4 lg:last:mr-0`}
              >
                <div className="mb-2 flex items-center">
                  <span className="mr-2 h-2 w-2 rounded-full bg-[#00FF00]" />
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">
                  {item.copy}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="rounded-[2rem] border border-[#00FF00]/30 bg-[radial-gradient(ellipse_at_bottom,rgba(0,255,0,0.16),transparent_70%)] px-5 py-14 text-center sm:px-10">
          <h2 className="text-3xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-5xl">
            Ready to Forge Your 2026 Legend
          </h2>
          <p className="mx-auto mt-3 max-w-md text-base text-zinc-400">
            Enter a GitHub handle and watch a year of commits become mythology
          </p>
          <button
            type="button"
            onClick={onTryIt}
            className="mt-8 rounded-full bg-[#00FF00] px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-[#070709] transition-transform hover:scale-[1.03]"
          >
            Unwrap a GitHub Handle
          </button>
        </section>

        <div className="mt-10 text-right font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
          Powered by Netlify
        </div>
      </div>
    </div>
  )
}
