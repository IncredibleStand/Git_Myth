import { useEffect, useId, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  ChevronRight,
  Crown,
  RotateCcw,
  Share2,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { HeroAvatarSvg, type AvatarState } from './HeroAvatarSvg'
import { soundtrack } from '../utils/soundtrack'
import type { BattleResponse, Hero } from '../types'

type Side = 'challenger' | 'opponent'
type SceneId = 'citadel' | 'ruins' | 'forge'
type Phase = 'intro' | 'fight' | 'victory'

interface Clash {
  id: number
  attacker: Side
  label: string
  value: number
}

interface Damage {
  id: number
  side: Side
  label: string
  value: number
}

interface BattleStageProps {
  result: BattleResponse
  onExit: () => void
  onRematch: () => void
}

const SCENES: { id: SceneId; label: string }[] = [
  { id: 'citadel', label: 'Neon Skyline Citadel' },
  { id: 'ruins', label: 'Astral Eclipse Ruins' },
  { id: 'forge', label: 'Volcanic Forge Bridge' },
]

const STRIKE_LABELS = [
  'CRIT!',
  'COMMIT SLASH!',
  'MERGE STRIKE!',
  'REBASE BLAST!',
  'PUSH THROUGH!',
]

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function HpBar({ value, align }: { value: number; align: 'left' | 'right' }) {
  const segments = 20
  const filled = Math.round((clamp(value, 0, 100) / 100) * segments)
  const tone =
    value > 55
      ? 'bg-[var(--accent)]'
      : value > 25
        ? 'bg-[#ff6319]'
        : 'bg-[#ff3898]'

  return (
    <div
      className={`flex w-full max-w-[160px] sm:max-w-[230px] ${
        align === 'right' ? 'justify-end' : 'justify-start'
      }`}
    >
      {Array.from({ length: segments }).map((_, i) => (
        <span
          key={i}
          className={`mr-0.5 h-2 flex-1 rounded-full transition-colors duration-300 last:mr-0 ${
            i < filled ? tone : 'bg-white/10'
          }`}
        />
      ))}
    </div>
  )
}

function FighterHud({
  hero,
  hp,
  align,
}: {
  hero: Hero
  hp: number
  align: 'left' | 'right'
}) {
  return (
    <div className={`min-w-0 flex-1 ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <div
        className={`flex items-center ${
          align === 'right' ? 'justify-end' : 'justify-start'
        }`}
      >
        <img
          src={hero.avatar_url}
          alt=""
          className={`h-7 w-7 shrink-0 rounded-full border border-white/20 object-cover sm:h-8 sm:w-8 ${
            align === 'left' ? 'mr-2' : 'order-2 ml-2'
          }`}
        />
        <div className="min-w-0">
          <div className="truncate font-display text-[11px] font-extrabold leading-none sm:text-sm">
            @{hero.username}
          </div>
          <div className="mt-1 truncate font-mono text-[8px] uppercase text-white/45 sm:text-[9px]">
            {hero.hero_class} • LVL {hero.level}
          </div>
        </div>
      </div>
      <div
        className={`mt-1.5 flex ${
          align === 'right' ? 'justify-end' : 'justify-start'
        }`}
      >
        <HpBar value={hp} align={align} />
      </div>
    </div>
  )
}

function BattleBackdrop({ scene }: { scene: SceneId }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const orb =
    scene === 'citadel'
      ? { x: 300, y: 170, r: 80, color: '#ccff33' }
      : scene === 'ruins'
        ? { x: 860, y: 205, r: 88, color: '#cbb2fe' }
        : { x: 930, y: 185, r: 92, color: '#ff8a00' }

  const embers = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        left: (i * 47 + 9) % 100,
        top: 50 + ((i * 19) % 44),
        delay: (i % 8) * 0.45,
        duration: 4 + (i % 5) * 0.8,
        size: 2 + (i % 3),
        color: scene === 'forge' ? '#ff8a00' : scene === 'ruins' ? '#cbb2fe' : '#ccff33',
      })),
    [scene]
  )

  return (
    <div className="absolute inset-0 overflow-hidden">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            {scene === 'citadel' && (
              <>
                <stop offset="0%" stopColor="#04050d" />
                <stop offset="52%" stopColor="#0c1526" />
                <stop offset="100%" stopColor="#1c2a37" />
              </>
            )}
            {scene === 'ruins' && (
              <>
                <stop offset="0%" stopColor="#070510" />
                <stop offset="52%" stopColor="#191128" />
                <stop offset="100%" stopColor="#2b1d3a" />
              </>
            )}
            {scene === 'forge' && (
              <>
                <stop offset="0%" stopColor="#0a0403" />
                <stop offset="52%" stopColor="#1d0a07" />
                <stop offset="100%" stopColor="#3a1408" />
              </>
            )}
          </linearGradient>
          <radialGradient id={`${uid}-orb`}>
            <stop offset="0%" stopColor={orb.color} stopOpacity="0.9" />
            <stop offset="42%" stopColor={orb.color} stopOpacity="0.4" />
            <stop offset="100%" stopColor={orb.color} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={orb.color} stopOpacity="0.18" />
            <stop offset="100%" stopColor="#050507" stopOpacity="0.9" />
          </linearGradient>
          <filter id={`${uid}-blur`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="18" />
          </filter>
        </defs>

        <rect width="1200" height="700" fill={`url(#${uid}-sky)`} />

        {Array.from({ length: 44 }).map((_, i) => (
          <circle
            key={i}
            cx={(i * 97) % 1200}
            cy={(i * 53) % 360}
            r={i % 6 === 0 ? 1.8 : 1}
            fill="#ffffff"
            opacity={0.16 + (i % 4) * 0.14}
          />
        ))}

        <circle
          cx={orb.x}
          cy={orb.y}
          r={orb.r * 2}
          fill={`url(#${uid}-orb)`}
          filter={`url(#${uid}-blur)`}
          opacity="0.65"
        />
        <circle cx={orb.x} cy={orb.y} r={orb.r} fill={orb.color} opacity="0.14" />
        <circle
          cx={orb.x}
          cy={orb.y}
          r={orb.r * 0.62}
          fill={scene === 'citadel' ? '#eaffb0' : scene === 'ruins' ? '#e7d9ff' : '#ffd0a8'}
          opacity="0.28"
        />

        {scene === 'citadel' && (
          <>
            <g fill="#070c15" opacity="0.96">
              <rect x="18" y="402" width="82" height="218" rx="10" />
              <rect x="112" y="348" width="58" height="272" rx="8" />
              <rect x="182" y="430" width="96" height="190" rx="12" />
              <rect x="292" y="380" width="48" height="240" rx="8" />
              <rect x="352" y="440" width="76" height="180" rx="10" />
              <rect x="442" y="360" width="62" height="260" rx="9" />
              <rect x="518" y="420" width="88" height="200" rx="11" />
              <rect x="620" y="372" width="54" height="248" rx="8" />
              <rect x="688" y="438" width="84" height="182" rx="10" />
              <rect x="786" y="390" width="52" height="230" rx="8" />
              <rect x="852" y="430" width="92" height="190" rx="12" />
              <rect x="958" y="356" width="60" height="264" rx="9" />
              <rect x="1032" y="420" width="84" height="200" rx="11" />
              <rect x="1130" y="392" width="56" height="228" rx="8" />
            </g>
            <g fill="#ccff33" opacity="0.5">
              {Array.from({ length: 46 }).map((_, i) => (
                <rect
                  key={i}
                  x={28 + (i % 15) * 76}
                  y={430 + Math.floor(i / 15) * 34}
                  width="5"
                  height="8"
                  rx="1"
                />
              ))}
            </g>
            <path d="M0 620 Q600 556 1200 620" fill="none" stroke="#ccff33" strokeWidth="1.5" opacity="0.22" />
          </>
        )}

        {scene === 'ruins' && (
          <>
            <g fill="none" stroke="#2a2438" strokeWidth="12" strokeLinecap="round">
              <path d="M70 630 L70 410 Q150 320 230 410 L230 630" />
              <path d="M300 630 L300 452 Q370 382 440 452 L440 630" opacity="0.72" />
              <path d="M860 630 L860 420 Q940 340 1020 420 L1020 630" opacity="0.8" />
              <path d="M1080 630 L1080 468 Q1135 412 1190 468 L1190 630" opacity="0.55" />
            </g>
            <g fill="#151020">
              <rect x="52" y="396" width="26" height="234" rx="8" />
              <rect x="222" y="396" width="26" height="234" rx="8" />
              <rect x="284" y="440" width="22" height="190" rx="7" />
              <rect x="426" y="440" width="22" height="190" rx="7" />
              <rect x="844" y="406" width="24" height="224" rx="8" />
              <rect x="1008" y="406" width="24" height="224" rx="8" />
              <rect x="1068" y="454" width="20" height="176" rx="6" />
              <rect x="1180" y="454" width="20" height="176" rx="6" />
            </g>
            <g fill="#cbb2fe" opacity="0.42">
              <circle cx="150" cy="356" r="3" />
              <circle cx="370" cy="412" r="2.5" />
              <circle cx="940" cy="372" r="3" />
              <circle cx="1120" cy="440" r="2" />
            </g>
            <path d="M0 628 Q600 574 1200 628" fill="none" stroke="#cbb2fe" strokeWidth="1.5" opacity="0.24" />
          </>
        )}

        {scene === 'forge' && (
          <>
            <path
              d="M0 620 L190 432 L356 540 L536 378 L756 560 L940 438 L1200 624 Z"
              fill="#180b08"
            />
            <path d="M476 486 L558 408 L642 486 L612 534 L506 534 Z" fill="#ff6319" opacity="0.78" />
            <path d="M512 500 L558 446 L606 500 L586 526 L532 526 Z" fill="#ffd0a8" opacity="0.55" />
            <path d="M0 642 Q300 592 600 632 T1200 622 L1200 700 L0 700 Z" fill="#090404" />
            <g stroke="#ff6319" strokeWidth="3" opacity="0.42" fill="none">
              <path d="M120 646 Q180 622 244 652" />
              <path d="M330 676 Q392 648 456 680" />
              <path d="M720 660 Q784 632 848 662" />
              <path d="M920 682 Q984 650 1048 684" />
            </g>
            <ellipse cx="600" cy="470" rx="300" ry="90" fill="#ff8a00" opacity="0.08" />
          </>
        )}

        <ellipse cx="600" cy="652" rx="640" ry="120" fill={`url(#${uid}-floor)`} />
        <path d="M0 628 Q600 566 1200 628 L1200 700 L0 700 Z" fill="#050507" opacity="0.88" />
      </svg>

      {embers.map((ember, i) => (
        <span
          key={i}
          className="battle-ember"
          style={{
            left: `${ember.left}%`,
            top: `${ember.top}%`,
            width: ember.size,
            height: ember.size,
            backgroundColor: ember.color,
            boxShadow: `0 0 8px ${ember.color}`,
            animationDelay: `${ember.delay}s`,
            animationDuration: `${ember.duration}s`,
          }}
        />
      ))}
    </div>
  )
}

export function BattleStage({ result, onExit, onRematch }: BattleStageProps) {
  const challengerWon = result.outcome.winner === result.challenger.username
  const [phase, setPhase] = useState<Phase>('intro')
  const [round, setRound] = useState(0)
  const [clash, setClash] = useState<Clash | null>(null)
  const [damage, setDamage] = useState<Damage[]>([])
  const [shaking, setShaking] = useState(false)
  const [hp, setHp] = useState({ challenger: 100, opponent: 100 })
  const [scene, setScene] = useState<SceneId>('citadel')
  const [muted, setMuted] = useState(soundtrack.isMuted())
  const [boop, setBoop] = useState<{ side: Side; id: number } | null>(null)
  const [shared, setShared] = useState(false)

  const finalHp = {
    challenger: challengerWon
      ? Math.max(18, Math.min(100, result.outcome.challenger_hp_left))
      : 0,
    opponent: challengerWon
      ? 0
      : Math.max(18, Math.min(100, result.outcome.opponent_hp_left)),
  }

  const roundHp = (index: number) => {
    const t = index / 3
    return {
      challenger: Math.round(100 + (finalHp.challenger - 100) * t),
      opponent: Math.round(100 + (finalHp.opponent - 100) * t),
    }
  }

  const triggerClash = (roundIndex: number) => {
    const attacker: Side =
      roundIndex === 2
        ? challengerWon
          ? 'challenger'
          : 'opponent'
        : roundIndex === 1
          ? 'challenger'
          : 'opponent'
    const attackerHero =
      attacker === 'challenger' ? result.challenger : result.opponent
    const defender: Side = attacker === 'challenger' ? 'opponent' : 'challenger'
    const value = Math.max(
      88,
      Math.round(attackerHero.attack * (2.6 + roundIndex * 0.4))
    )
    const label = STRIKE_LABELS[(roundIndex - 1) % STRIKE_LABELS.length]
    const id = Date.now() + roundIndex

    setClash({ id, attacker, label, value })
    setDamage((prev) => [...prev, { id, side: defender, label, value }])
    setShaking(true)
    setHp(roundHp(roundIndex))
    soundtrack.playSfx('clash')
    window.setTimeout(() => soundtrack.playSfx('slash'), 90)
    window.setTimeout(() => setShaking(false), 340)
    window.setTimeout(() => setClash(null), 620)
    window.setTimeout(
      () => setDamage((prev) => prev.filter((item) => item.id !== id)),
      1350
    )
  }

  useEffect(() => {
    setPhase('intro')
    setRound(0)
    setClash(null)
    setDamage([])
    setHp({ challenger: 100, opponent: 100 })
    setBoop(null)
    setShared(false)

    const timers = [
      window.setTimeout(() => {
        setPhase('fight')
        setRound(1)
        triggerClash(1)
      }, 950),
      window.setTimeout(() => {
        setRound(2)
        triggerClash(2)
      }, 1900),
      window.setTimeout(() => {
        setRound(3)
        triggerClash(3)
      }, 2850),
      window.setTimeout(() => {
        setPhase('victory')
        setHp(finalHp)
        soundtrack.playSfx('victory')
      }, 3850),
    ]

    return () => timers.forEach((timer) => window.clearTimeout(timer))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.battle.id])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onExit])

  const stateFor = (side: Side): AvatarState => {
    if (boop?.side === side) return 'taunt'
    if (phase === 'victory') {
      return side === (challengerWon ? 'challenger' : 'opponent')
        ? 'victory'
        : 'defeat'
    }
    if (clash?.attacker === side) return 'attack'
    if (clash) return 'hit'
    return 'idle'
  }

  const handleBoop = (side: Side) => {
    const id = Date.now()
    setBoop({ side, id })
    soundtrack.playSfx('boop')
    window.setTimeout(() => soundtrack.playSfx('taunt'), 130)
    window.setTimeout(
      () => setBoop((current) => (current?.id === id ? null : current)),
      1000
    )
  }

  const toggleMute = () => {
    const next = soundtrack.toggleMuted()
    setMuted(next)
  }

  const shareDuel = async () => {
    const text = `@${result.challenger.username} vs @${result.opponent.username} — @${result.outcome.winner} takes the crown in the CommitQuest '26 arena.`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'CommitQuest Duel', text })
      } else {
        await navigator.clipboard.writeText(text)
      }
      setShared(true)
      window.setTimeout(() => setShared(false), 2200)
    } catch {
      // Sharing was cancelled or denied.
    }
  }

  const nextScene = () => {
    const index = SCENES.findIndex((item) => item.id === scene)
    setScene(SCENES[(index + 1) % SCENES.length].id)
    soundtrack.playSfx('whoosh')
  }

  const sceneLabel = SCENES.find((item) => item.id === scene)?.label ?? ''
  const winnerSide: Side = challengerWon ? 'challenger' : 'opponent'

  const roundLog = [
    `${result.challenger.hero_class} opens with a ${result.challenger.signature_weapon} feint.`,
    `${result.opponent.hero_class} answers with a commit-chain counter.`,
    `@${result.outcome.winner} closes the duel in ${result.outcome.rounds} rounds.`,
  ]

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#070709] text-white">
      <BattleBackdrop scene={scene} />

      <div className="relative z-10 flex h-[100dvh] flex-col">
        {/* Top chrome */}
        <div className="flex items-center justify-between px-3 pt-3 sm:px-6 sm:pt-5">
          <div className="flex items-center rounded-full border border-white/15 bg-black/45 px-3 py-1.5 backdrop-blur">
            <span className="mr-2 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-white/80 sm:text-[10px]">
              CommitQuest Arena
            </span>
          </div>

          <div className="flex items-center">
            <button
              type="button"
              onClick={nextScene}
              className="mr-2 hidden items-center rounded-full border border-white/15 bg-black/45 px-3 py-1.5 font-mono text-[9px] uppercase text-white/60 backdrop-blur transition-colors hover:border-[var(--accent)] hover:text-white sm:flex"
            >
              {sceneLabel}
              <ChevronRight className="ml-1 h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute arena' : 'Mute arena'}
              className="mr-2 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/70 backdrop-blur transition-colors hover:border-[var(--accent)] hover:text-white"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onExit}
              aria-label="Exit arena"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/70 backdrop-blur transition-colors hover:border-[#ff3898] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* HUD */}
        <div className="px-3 pt-3 sm:px-6">
          <div className="flex items-stretch justify-between">
            <FighterHud hero={result.challenger} hp={hp.challenger} align="left" />
            <div className="mx-2 flex shrink-0 flex-col items-center justify-center sm:mx-4">
              <div className="rounded-full border border-white/15 bg-black/45 px-2.5 py-1 font-display text-[10px] font-extrabold uppercase tracking-wider backdrop-blur sm:text-xs">
                Round {Math.max(1, round)}
              </div>
              <div className="mt-1 font-mono text-[8px] text-white/35">/ 03</div>
            </div>
            <FighterHud hero={result.opponent} hp={hp.opponent} align="right" />
          </div>
        </div>

        {/* Stage */}
        <div className={`relative flex-1 ${shaking ? 'arena-shake' : ''}`}>
          {/* Center clash */}
          {clash && (
            <div
              key={clash.id}
              className="pointer-events-none absolute left-1/2 top-[43%] z-30 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="spark-stack">
                <div className="spark-core" />
                <div className="spark-ring" />
              </div>
              <div className="damage-number absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap text-center font-display text-lg font-extrabold text-[var(--accent)] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-2xl">
                -{clash.value}
                <span className="ml-2 font-mono text-[10px] font-bold uppercase text-white sm:text-xs">
                  {clash.label}
                </span>
              </div>
            </div>
          )}

          {/* Floating damage numbers on the defender */}
          {damage.map((item) => (
            <div
              key={item.id}
              className={`damage-number pointer-events-none absolute top-[34%] z-20 font-display text-base font-extrabold drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-xl ${
                item.side === 'challenger'
                  ? 'left-[12%] text-[#ff3898]'
                  : 'right-[12%] text-[#ff6319]'
              }`}
            >
              -{item.value}
              <span className="ml-1 font-mono text-[8px] uppercase text-white/80 sm:text-[10px]">
                {item.label}
              </span>
            </div>
          ))}

          {/* Fighters */}
          <div
            className={`absolute inset-x-0 flex items-end justify-between px-[4%] transition-all duration-500 sm:px-[9%] ${
              phase === 'victory' ? 'bottom-[34%] sm:bottom-[32%]' : 'bottom-[13%] sm:bottom-[11%]'
            }`}
          >
            <button
              type="button"
              onClick={() => handleBoop('challenger')}
              aria-label={`Boop ${result.challenger.username}`}
              className="group block min-w-[108px] max-w-[300px] cursor-pointer text-center focus:outline-none"
            >
              <HeroAvatarSvg
                hero={result.challenger}
                state={stateFor('challenger')}
                side="left"
                className="mx-auto w-[34vw] max-w-[300px] min-w-[108px] transition-transform duration-300 group-hover:-translate-y-1"
              />
              <div className="pointer-events-none mt-1 font-mono text-[8px] uppercase tracking-wider text-white/30">
                tap to taunt
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleBoop('opponent')}
              aria-label={`Boop ${result.opponent.username}`}
              className="group block min-w-[108px] max-w-[300px] cursor-pointer text-center focus:outline-none"
            >
              <HeroAvatarSvg
                hero={result.opponent}
                state={stateFor('opponent')}
                side="right"
                className="mx-auto w-[34vw] max-w-[300px] min-w-[108px] transition-transform duration-300 group-hover:-translate-y-1"
              />
              <div className="pointer-events-none mt-1 font-mono text-[8px] uppercase tracking-wider text-white/30">
                tap to taunt
              </div>
            </button>
          </div>

          {/* Scene dots (mobile) */}
          <div className="absolute left-1/2 top-[62%] z-20 flex -translate-x-1/2 sm:hidden">
            {SCENES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setScene(item.id)
                  soundtrack.playSfx('whoosh')
                }}
                aria-label={item.label}
                className={`mr-2 h-1.5 rounded-full transition-all last:mr-0 ${
                  scene === item.id ? 'w-5 bg-[var(--accent)]' : 'w-1.5 bg-white/25'
                }`}
              />
            ))}
          </div>

          {/* Intro banner */}
          {phase === 'intro' && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#070709]/55 px-4 backdrop-blur-[2px]">
              <div className="mask-line w-full text-center">
                <div className="mask-reveal font-display text-[clamp(1.7rem,8vw,5rem)] font-extrabold uppercase leading-[0.9] tracking-tight">
                  {result.challenger.username}
                </div>
              </div>
              <div className="my-2 font-display text-[clamp(2.4rem,11vw,6rem)] font-extrabold leading-none text-[var(--accent)] sm:my-3">
                VS
              </div>
              <div className="mask-line w-full text-center">
                <div className="mask-reveal delay-1 font-display text-[clamp(1.7rem,8vw,5rem)] font-extrabold uppercase leading-[0.9] tracking-tight text-stroke">
                  {result.opponent.username}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-center font-mono text-[9px] uppercase tracking-wider text-white/50 sm:text-[10px]">
                <span className="mr-2 mb-1 rounded-full border border-white/15 px-2.5 py-1">
                  {result.challenger.hero_class}
                </span>
                <span className="mb-1 rounded-full border border-white/15 px-2.5 py-1">
                  {result.opponent.hero_class}
                </span>
              </div>
            </div>
          )}

          {/* Victory aura particles */}
          {phase === 'victory' && (
            <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
              {Array.from({ length: 20 }).map((_, index) => {
                const angle = (index / 20) * Math.PI * 2
                const distance = 36 + (index % 5) * 28
                return (
                  <span
                    key={index}
                    className="od-particle"
                    style={
                      {
                        left: challengerWon ? '24%' : '76%',
                        top: '56%',
                        '--dx': `${Math.cos(angle) * distance}px`,
                        '--dy': `${Math.sin(angle) * distance}px`,
                        animationDelay: `${(index % 6) * 0.07}s`,
                        width: 4 + (index % 3) * 2,
                        height: 4 + (index % 3) * 2,
                        backgroundColor:
                          index % 2 === 0 ? '#ffd166' : '#ffffff',
                      } as CSSProperties
                    }
                  />
                )
              })}
            </div>
          )}

          {/* Victory panel */}
          {phase === 'victory' && (
            <div className="absolute inset-x-0 bottom-0 z-40 px-2 pb-2 sm:px-5 sm:pb-5">
              <div className="animate-slideUpFade mx-auto max-h-[44vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] border border-white/15 bg-[#0b0b10]/95 p-4 shadow-[0_20px_80px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-6">
                <div className="mb-3 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-full bg-[var(--accent)] px-3 py-1 font-mono text-[9px] font-bold uppercase text-[#09090b] sm:text-[10px]">
                    <Crown className="mr-1.5 h-3 w-3" />
                    Victory
                  </div>
                  <div className="font-mono text-[9px] uppercase text-white/40 sm:text-[10px]">
                    {result.outcome.rounds} rounds • {sceneLabel}
                  </div>
                </div>

                <h2 className="mb-2 font-display text-2xl font-extrabold leading-[0.95] tracking-tight sm:text-4xl">
                  @{result.outcome.winner}
                  <span className="ml-2 text-[var(--accent)]">TAKES THE CROWN.</span>
                </h2>

                <p className="mb-4 max-w-2xl text-sm leading-relaxed text-white/70">
                  {result.commentary}
                </p>

                <div className="mb-4 space-y-1.5">
                  {roundLog.map((line, index) => (
                    <div
                      key={index}
                      className="flex items-start font-mono text-[10px] leading-relaxed text-white/55 sm:text-[11px]"
                    >
                      <span className="mr-2 shrink-0 font-bold text-[var(--accent)]">
                        0{index + 1}
                      </span>
                      <span>{line}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap">
                  <button
                    type="button"
                    onClick={onRematch}
                    className="mb-2 mr-2 flex items-center rounded-full bg-[var(--accent)] px-4 py-2.5 font-mono text-[10px] font-bold uppercase text-[#09090b] transition-transform hover:scale-[1.03] sm:text-[11px]"
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    Rematch
                  </button>
                  <button
                    type="button"
                    onClick={() => void shareDuel()}
                    className="mb-2 mr-2 flex items-center rounded-full border border-white/20 px-4 py-2.5 font-mono text-[10px] font-bold uppercase text-white transition-colors hover:border-[var(--accent)] sm:text-[11px]"
                  >
                    <Share2 className="mr-1.5 h-3.5 w-3.5" />
                    {shared ? 'Copied!' : 'Share Duel'}
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="mb-2 flex items-center rounded-full border border-white/20 px-4 py-2.5 font-mono text-[10px] font-bold uppercase text-white/70 transition-colors hover:border-[#ff3898] hover:text-white sm:text-[11px]"
                  >
                    <X className="mr-1.5 h-3.5 w-3.5" />
                    Exit Arena
                  </button>
                </div>

                <div className="mt-1 flex items-center justify-between font-mono text-[8px] uppercase text-white/25 sm:text-[9px]">
                  <span className="flex items-center">
                    <Swords className="mr-1 h-3 w-3" />
                    {challengerWon ? result.opponent.username : result.challenger.username} kneels
                  </span>
                  <span>Champion: @{winnerSide === 'challenger' ? result.challenger.username : result.opponent.username}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
