import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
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
import {
  HeroAvatarSvg,
  resolveArchetype,
  type Archetype,
  type AvatarState,
} from './HeroAvatarSvg'
import { soundtrack } from '../utils/soundtrack'
import type { BattleResponse, Hero } from '../types'

type Side = 'challenger' | 'opponent'
type SceneId = 'citadel' | 'ruins' | 'forge'
type Phase = 'tape' | 'fight' | 'victory'
type ProjectileKind = 'blade' | 'hammer' | 'orb' | 'bolt' | 'wave'

interface DamagePop {
  id: number
  side: Side
  value: number
  label: string
}

interface StrikeAnim {
  id: number
  attacker: Side
  blocked: boolean
  crit: boolean
}

interface RoundBeat {
  round: number
  attacker: Side
  defender: Side
  damage: number
  blocked: boolean
  crit: boolean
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

const ARCHETYPE_FX: Record<
  Archetype,
  { kind: ProjectileKind; color: string }
> = {
  netrunner: { kind: 'blade', color: '#ccff33' },
  paladin: { kind: 'hammer', color: '#ffd166' },
  chronomancer: { kind: 'orb', color: '#cbb2fe' },
  mecha: { kind: 'bolt', color: '#38e54d' },
  ronin: { kind: 'wave', color: '#ff3898' },
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function HpBar({ value, align }: { value: number; align: 'left' | 'right' }) {
  const tone =
    value > 55
      ? 'bg-[var(--accent)]'
      : value > 25
        ? 'bg-[#ff6319]'
        : 'bg-[#ff3898]'

  return (
    <div
      className={`relative h-2.5 w-full max-w-[160px] overflow-hidden rounded-full bg-white/10 sm:max-w-[230px] ${
        align === 'right' ? 'ml-auto' : ''
      }`}
    >
      <div
        className={`absolute top-0 h-full rounded-full transition-[width] duration-700 ease-out ${
          align === 'right' ? 'right-0' : 'left-0'
        } ${tone}`}
        style={{ width: `${clamp(value, 0, 100)}%` }}
      />
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, transparent 0, transparent calc(5% - 1px), rgba(0,0,0,0.35) calc(5% - 1px), rgba(0,0,0,0.35) 5%)',
        }}
      />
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
        className={`mt-1.5 flex items-center ${
          align === 'right' ? 'justify-end' : 'justify-start'
        }`}
      >
        <HpBar value={hp} align={align} />
        <span className="ml-2 font-mono text-[8px] font-bold text-white/45">
          {Math.round(hp)}%
        </span>
      </div>
    </div>
  )
}

function Projectile({
  attacker,
  kind,
  color,
}: {
  attacker: Side
  kind: ProjectileKind
  color: string
}) {
  return (
    <div
      className={`projectile-layer ${
        attacker === 'challenger'
          ? 'projectile-from-left'
          : 'projectile-from-right'
      }`}
    >
      {kind === 'orb' && (
        <div
          className="projectile-orb"
          style={{
            background: `radial-gradient(circle, #ffffff, ${color} 42%, transparent 72%)`,
            boxShadow: `0 0 30px ${color}`,
          }}
        />
      )}
      {kind === 'blade' && (
        <div
          className="projectile-blade"
          style={{
            background: `linear-gradient(90deg, transparent, ${color}, #ffffff)`,
            boxShadow: `0 0 22px ${color}`,
          }}
        />
      )}
      {kind === 'bolt' && (
        <svg viewBox="0 0 80 80" className="h-full w-full">
          <path
            d="M12 8 L42 34 L28 38 L64 70 L34 44 L48 40 Z"
            fill={color}
            style={{ filter: `drop-shadow(0 0 8px ${color})` }}
          />
        </svg>
      )}
      {kind === 'hammer' && (
        <div
          className="projectile-hammer"
          style={{ borderColor: color, boxShadow: `0 0 24px ${color}` }}
        />
      )}
      {kind === 'wave' && (
        <div
          className="projectile-wave"
          style={{ borderColor: color, boxShadow: `0 0 22px ${color}` }}
        />
      )}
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
        color:
          scene === 'forge'
            ? '#ff8a00'
            : scene === 'ruins'
              ? '#cbb2fe'
              : '#ccff33',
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
          fill={
            scene === 'citadel'
              ? '#eaffb0'
              : scene === 'ruins'
                ? '#e7d9ff'
                : '#ffd0a8'
          }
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
            <path
              d="M0 620 Q600 556 1200 620"
              fill="none"
              stroke="#ccff33"
              strokeWidth="1.5"
              opacity="0.22"
            />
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
            <path
              d="M0 628 Q600 574 1200 628"
              fill="none"
              stroke="#cbb2fe"
              strokeWidth="1.5"
              opacity="0.24"
            />
          </>
        )}

        {scene === 'forge' && (
          <>
            <path
              d="M0 620 L190 432 L356 540 L536 378 L756 560 L940 438 L1200 624 Z"
              fill="#180b08"
            />
            <path
              d="M476 486 L558 408 L642 486 L612 534 L506 534 Z"
              fill="#ff6319"
              opacity="0.78"
            />
            <path
              d="M512 500 L558 446 L606 500 L586 526 L532 526 Z"
              fill="#ffd0a8"
              opacity="0.55"
            />
            <path
              d="M0 642 Q300 592 600 632 T1200 622 L1200 700 L0 700 Z"
              fill="#090404"
            />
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
        <path
          d="M0 628 Q600 566 1200 628 L1200 700 L0 700 Z"
          fill="#050507"
          opacity="0.88"
        />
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
  const firstStrike: Side =
    result.challenger.speed >= result.opponent.speed
      ? 'challenger'
      : 'opponent'
  const sameArchetype =
    resolveArchetype(result.challenger) === resolveArchetype(result.opponent)

  const finalHp = {
    challenger: challengerWon
      ? Math.max(18, Math.min(100, result.outcome.challenger_hp_left))
      : 0,
    opponent: challengerWon
      ? 0
      : Math.max(18, Math.min(100, result.outcome.opponent_hp_left)),
  }

  const [phase, setPhase] = useState<Phase>('tape')
  const [round, setRound] = useState(0)
  const [hp, setHp] = useState({ challenger: 100, opponent: 100 })
  const [beats, setBeats] = useState<RoundBeat[]>([])
  const [ticker, setTicker] = useState<string | null>(null)
  const [projectile, setProjectile] = useState<{
    id: number
    attacker: Side
    kind: ProjectileKind
    color: string
  } | null>(null)
  const [anim, setAnim] = useState<StrikeAnim | null>(null)
  const [damage, setDamage] = useState<DamagePop[]>([])
  const [shaking, setShaking] = useState(false)
  const [scene, setScene] = useState<SceneId>('citadel')
  const [muted, setMuted] = useState(soundtrack.isMuted())
  const [boop, setBoop] = useState<{ side: Side; id: number } | null>(null)
  const [shared, setShared] = useState(false)

  const timersRef = useRef<number[]>([])

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timersRef.current.push(id)
    return id
  }, [])

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
  }, [])

  useEffect(() => {
    clearTimers()
    setPhase('tape')
    setRound(0)
    setHp({ challenger: 100, opponent: 100 })
    setBeats([])
    setTicker(null)
    setProjectile(null)
    setAnim(null)
    setDamage([])
    setShaking(false)
    setBoop(null)
    setShared(false)
    return clearTimers
  }, [result.battle.id, clearTimers])

  useEffect(() => {
    if (phase !== 'tape') return
    const timer = window.setTimeout(() => setPhase('fight'), 1500)
    return () => window.clearTimeout(timer)
  }, [phase])

  const hpAfter = (index: number) => {
    const t = index / 3
    return {
      challenger: Math.round(100 + (finalHp.challenger - 100) * t),
      opponent: Math.round(100 + (finalHp.opponent - 100) * t),
    }
  }

  const playRound = (roundIndex: number) => {
    const attacker: Side =
      roundIndex === 3
        ? challengerWon
          ? 'challenger'
          : 'opponent'
        : roundIndex === 1
          ? firstStrike
          : firstStrike === 'challenger'
            ? 'opponent'
            : 'challenger'
    const defender: Side = attacker === 'challenger' ? 'opponent' : 'challenger'
    const attackerHero =
      attacker === 'challenger' ? result.challenger : result.opponent
    const fx = ARCHETYPE_FX[resolveArchetype(attackerHero)]
    const blocked = roundIndex === 2
    const crit = roundIndex === 3
    const baseDamage = Math.max(
      24,
      Math.round(attackerHero.attack * 0.42 + roundIndex * 9)
    )
    const value = Math.round(baseDamage * (crit ? 1.5 : blocked ? 0.4 : 1))
    const id = Date.now() + roundIndex

    setRound(roundIndex)
    setTicker(
      `ROUND ${roundIndex} OF 3 — @${attackerHero.username} unleashes ${attackerHero.top_language} ${attackerHero.signature_weapon}!`
    )
    setProjectile({ id, attacker, kind: fx.kind, color: fx.color })
    soundtrack.playSfx('whoosh')

    schedule(() => {
      setProjectile(null)
      setAnim({ id, attacker, blocked, crit })
      setDamage((prev) => [
        ...prev,
        {
          id,
          side: defender,
          value,
          label: blocked ? 'BLOCKED' : crit ? 'CRIT!' : 'SLASH!',
        },
      ])
      setShaking(true)
      setHp(hpAfter(roundIndex))
      setBeats((prev) => [
        ...prev,
        { round: roundIndex, attacker, defender, damage: value, blocked, crit },
      ])
      setTicker(
        blocked
          ? `ROUND ${roundIndex} OF 3 — @${attackerHero.username} strikes, but @${defender === 'challenger' ? result.challenger.username : result.opponent.username} shields the blow!`
          : crit
            ? `ROUND ${roundIndex} OF 3 — FINISHER! @${attackerHero.username} lands a critical ${value} DMG blow!`
            : `ROUND ${roundIndex} OF 3 — @${attackerHero.username} lands ${value} DMG!`
      )
      soundtrack.playSfx(blocked ? 'hit' : crit ? 'clash' : 'slash')
      schedule(() => setShaking(false), 320)
      schedule(() => setAnim(null), 650)
      schedule(
        () => setDamage((prev) => prev.filter((item) => item.id !== id)),
        1600
      )
    }, 1200)
  }

  useEffect(() => {
    if (phase !== 'fight') return
    const timers = [
      window.setTimeout(() => playRound(1), 200),
      window.setTimeout(() => playRound(2), 2300),
      window.setTimeout(() => playRound(3), 4400),
      window.setTimeout(() => {
        setHp(finalHp)
        setTicker(null)
        setPhase('victory')
        soundtrack.playSfx('victory')
      }, 6500),
    ]
    return () => timers.forEach((timer) => window.clearTimeout(timer))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, result.battle.id])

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

  useEffect(() => clearTimers, [clearTimers])

  const stateFor = (side: Side): AvatarState => {
    if (boop?.side === side) return 'taunt'
    if (phase === 'victory') {
      return side === (challengerWon ? 'challenger' : 'opponent')
        ? 'victory'
        : 'defeat'
    }
    if (anim?.attacker === side) return 'attack'
    if (anim) return 'hit'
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
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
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
              <div className="mt-1 font-mono text-[8px] uppercase text-white/35">
                {firstStrike === 'challenger'
                  ? result.challenger.username
                  : result.opponent.username}{' '}
                first
              </div>
            </div>
            <FighterHud hero={result.opponent} hp={hp.opponent} align="right" />
          </div>
        </div>

        {/* Stage */}
        <div className={`relative flex-1 ${shaking ? 'arena-shake' : ''}`}>
          {/* Round & action ticker */}
          {ticker && phase === 'fight' && (
            <div
              key={ticker}
              className="pointer-events-none absolute left-1/2 top-[3%] z-30 w-[94%] max-w-2xl -translate-x-1/2 text-center"
            >
              <div className="animate-slideDown inline-block rounded-full border border-white/15 bg-black/65 px-3 py-1.5 font-mono text-[9px] font-bold uppercase leading-relaxed text-white backdrop-blur sm:text-[10px]">
                {ticker}
              </div>
            </div>
          )}

          {/* Projectile */}
          {projectile && (
            <Projectile
              key={projectile.id}
              attacker={projectile.attacker}
              kind={projectile.kind}
              color={projectile.color}
            />
          )}

          {/* Shield pulse */}
          {anim?.blocked && (
            <div
              key={`shield-${anim.id}`}
              className={`pointer-events-none absolute top-[40%] z-30 ${
                anim.attacker === 'challenger' ? 'right-[16%]' : 'left-[16%]'
              }`}
            >
              <div className="shield-ring" />
            </div>
          )}

          {/* Floating damage numbers */}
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
              phase === 'victory'
                ? 'bottom-[40%] sm:bottom-[36%]'
                : 'bottom-[8%] sm:bottom-[7%]'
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
                className="mx-auto w-[32vw] max-w-[280px] min-w-[108px] transition-transform duration-300 group-hover:-translate-y-1"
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
                alt={sameArchetype}
                className="mx-auto w-[32vw] max-w-[280px] min-w-[108px] transition-transform duration-300 group-hover:-translate-y-1"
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

          {/* Tale of the Tape */}
          {phase === 'tape' && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#070709]/70 px-3 backdrop-blur-sm sm:px-6">
              <div className="animate-scalePop w-full max-w-2xl rounded-3xl border border-white/15 bg-[#0b0b10]/95 p-4 shadow-[0_20px_80px_rgba(0,0,0,0.8)] sm:p-7">
                <div className="mb-3 flex items-center justify-between">
                  <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-[var(--accent)] sm:text-[10px]">
                    Tale of the Tape
                  </div>
                  <div className="font-mono text-[8px] uppercase text-white/35">
                    2026 GitHub History
                  </div>
                </div>

                <div className="mb-4 flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-lg font-extrabold sm:text-2xl">
                      @{result.challenger.username}
                    </div>
                    <div className="truncate font-mono text-[8px] uppercase text-white/40 sm:text-[9px]">
                      {result.challenger.hero_class}
                    </div>
                  </div>
                  <div className="mx-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] font-mono text-[10px] font-black text-[#09090b] sm:mx-4 sm:h-11 sm:w-11">
                    VS
                  </div>
                  <div className="min-w-0 flex-1 text-right">
                    <div className="truncate font-display text-lg font-extrabold sm:text-2xl">
                      @{result.opponent.username}
                    </div>
                    <div className="truncate font-mono text-[8px] uppercase text-white/40 sm:text-[9px]">
                      {result.opponent.hero_class}
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      label: 'ATK',
                      sub: 'Commit Volume Power',
                      a: result.challenger.attack,
                      b: result.opponent.attack,
                    },
                    {
                      label: 'DEF',
                      sub: 'Repo & Streak Armor',
                      a: result.challenger.defense,
                      b: result.opponent.defense,
                    },
                    {
                      label: 'SPD',
                      sub: 'Strike Priority',
                      a: result.challenger.speed,
                      b: result.opponent.speed,
                    },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <div className="mb-1 flex items-center justify-between font-mono text-[9px] uppercase">
                        <span
                          className={`font-bold ${
                            stat.a >= stat.b
                              ? 'text-[var(--accent)]'
                              : 'text-white/60'
                          }`}
                        >
                          {stat.a}
                        </span>
                        <span className="text-white/40">
                          {stat.label} • {stat.sub}
                        </span>
                        <span
                          className={`font-bold ${
                            stat.b >= stat.a
                              ? 'text-[var(--accent)]'
                              : 'text-white/60'
                          }`}
                        >
                          {stat.b}
                        </span>
                      </div>
                      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="mr-0.5 h-full rounded-full bg-[var(--accent)]"
                          style={{
                            width: `${(stat.a / Math.max(1, stat.a + stat.b)) * 100}%`,
                          }}
                        />
                        <div
                          className="h-full rounded-full bg-[#ff3898]"
                          style={{
                            width: `${(stat.b / Math.max(1, stat.a + stat.b)) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex min-w-0 items-center font-mono text-[9px] uppercase text-white/50">
                    <span className="mr-1.5 h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[var(--accent)]" />
                    <span className="truncate">
                      @
                      {firstStrike === 'challenger'
                        ? result.challenger.username
                        : result.opponent.username}{' '}
                      strikes first!
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhase('fight')}
                    className="ml-2 shrink-0 rounded-full bg-[var(--accent)] px-5 py-2 font-mono text-[10px] font-bold uppercase text-[#09090b]"
                  >
                    FIGHT!
                  </button>
                </div>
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
                        top: '46%',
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

          {/* Victory card */}
          {phase === 'victory' && (
            <div className="absolute inset-x-0 bottom-0 z-40 px-2 pb-2 sm:px-5 sm:pb-5">
              <div className="animate-slideUpFade mx-auto max-h-[56vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] border border-white/15 bg-[#0b0b10]/95 p-4 shadow-[0_20px_80px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-6">
                <div className="mb-3 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-full bg-[var(--accent)] px-3 py-1 font-mono text-[9px] font-bold uppercase text-[#09090b] sm:text-[10px]">
                    <Crown className="mr-1.5 h-3 w-3" />
                    Victory
                  </div>
                  <div className="inline-flex items-center rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3 py-1 font-mono text-[9px] font-bold uppercase text-[var(--accent)] sm:text-[10px]">
                    +150 XP
                  </div>
                </div>

                <h2 className="mb-1 font-display text-[clamp(1.6rem,6vw,2.6rem)] font-extrabold leading-[0.95] tracking-tight">
                  @{result.outcome.winner}{' '}
                  <span className="text-[var(--accent)]">TAKES THE CROWN</span>
                </h2>
                <div className="mb-4 font-mono text-[9px] uppercase tracking-wider text-white/40">
                  3-Round Match Breakdown • {sceneLabel}
                </div>

                <div className="mb-4 grid grid-cols-1 sm:grid-cols-3">
                  {beats.map((beat) => (
                    <div
                      key={beat.round}
                      className="mb-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 sm:mb-0 sm:mr-2 sm:last:mr-0"
                    >
                      <div className="mb-1 flex items-center justify-between font-mono text-[8px] uppercase text-white/35">
                        <span>Round {beat.round}</span>
                        <span>
                          {beat.blocked
                            ? 'Blocked'
                            : beat.crit
                              ? 'Critical'
                              : 'Hit'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="truncate font-display text-[11px] font-bold">
                          @{beat.attacker === 'challenger' ? result.challenger.username : result.opponent.username}
                        </span>
                        <span
                          className={`ml-2 font-mono text-[10px] font-bold ${
                            beat.blocked ? 'text-[#cbb2fe]' : 'text-[#ccff33]'
                          }`}
                        >
                          -{beat.damage}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mb-4 text-sm leading-relaxed text-white/70">
                  {result.commentary}
                </p>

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
                    {challengerWon
                      ? result.opponent.username
                      : result.challenger.username}{' '}
                    kneels
                  </span>
                  <span>Champion: @{result.outcome.winner}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
