import { useId } from 'react'

export type AvatarState =
  | 'idle'
  | 'attack'
  | 'hit'
  | 'victory'
  | 'defeat'
  | 'taunt'

export type AvatarSide = 'left' | 'right'

export interface AvatarHero {
  username: string
  avatar_url: string
  top_language: string
  hero_class: string
  signature_weapon: string
  attack?: number
  level?: number
}

interface HeroAvatarSvgProps {
  hero: AvatarHero
  state?: AvatarState
  side?: AvatarSide
  variant?: 'full' | 'crest'
  className?: string
}

type Archetype =
  | 'netrunner'
  | 'paladin'
  | 'chronomancer'
  | 'duelist'
  | 'ranger'
  | 'wanderer'

type WeaponKind = 'blade' | 'daggers' | 'staff' | 'hammer'

interface Palette {
  primary: string
  secondary: string
  armor: string
  cloth: string
  glow: string
}

const PALETTES: Record<Archetype, Palette> = {
  netrunner: {
    primary: '#ccff33',
    secondary: '#38e54d',
    armor: '#101018',
    cloth: '#1b2430',
    glow: '#ccff33',
  },
  paladin: {
    primary: '#ffd166',
    secondary: '#cbb2fe',
    armor: '#1a1620',
    cloth: '#2a2230',
    glow: '#ffd166',
  },
  chronomancer: {
    primary: '#cbb2fe',
    secondary: '#ff3898',
    armor: '#141020',
    cloth: '#241b34',
    glow: '#cbb2fe',
  },
  duelist: {
    primary: '#ff3898',
    secondary: '#ff6319',
    armor: '#1a1014',
    cloth: '#2a1520',
    glow: '#ff3898',
  },
  ranger: {
    primary: '#38e54d',
    secondary: '#2b35ff',
    armor: '#0f1a16',
    cloth: '#10201a',
    glow: '#38e54d',
  },
  wanderer: {
    primary: '#ccff33',
    secondary: '#cbb2fe',
    armor: '#141418',
    cloth: '#1b1b22',
    glow: '#ccff33',
  },
}

export function resolveArchetype(hero: AvatarHero): Archetype {
  const text = `${hero.top_language} ${hero.hero_class}`.toLowerCase()
  if (/javascript|typescript|react|next|node|deno|vue|svelte|\bjs\b|\bts\b/.test(text)) {
    return 'netrunner'
  }
  if (/rust|\bc\b|\bgo\b|golang|zig|solidity|haskell/.test(text)) {
    return 'paladin'
  }
  if (/python|jupyter|django|flask|pandas|ml\b|data/.test(text)) {
    return 'chronomancer'
  }
  if (/ruby|php|rails|elixir|perl/.test(text)) {
    return 'duelist'
  }
  if (/swift|kotlin|java|android|dart|flutter/.test(text)) {
    return 'ranger'
  }
  return 'wanderer'
}

function resolveWeapon(signature: string): WeaponKind {
  const text = signature.toLowerCase()
  if (/dagger|fang|twin|shard|needle|razor/.test(text)) return 'daggers'
  if (/staff|wand|rod|scepter|orb|tome|grimoire/.test(text)) return 'staff'
  if (/hammer|maul|axe|gauntlet|fist|bludgeon/.test(text)) return 'hammer'
  return 'blade'
}

function Head({ archetype, palette }: { archetype: Archetype; palette: Palette }) {
  if (archetype === 'chronomancer') {
    return (
      <g>
        <path
          d="M96 142 Q88 96 120 80 Q152 96 144 142 Q132 152 120 150 Q108 152 96 142 Z"
          fill={palette.cloth}
          stroke={palette.primary}
          strokeWidth="1.5"
          opacity="0.95"
        />
        <path
          d="M102 120 Q120 112 138 120 L134 134 Q120 142 106 134 Z"
          fill="#05050a"
          stroke={palette.secondary}
          strokeWidth="1"
        />
        <circle cx="112" cy="124" r="3" fill={palette.primary} className="cq-eye" />
        <circle cx="128" cy="124" r="3" fill={palette.primary} className="cq-eye" />
        <circle cx="120" cy="86" r="5" fill={palette.secondary} opacity="0.8" />
      </g>
    )
  }

  if (archetype === 'paladin') {
    return (
      <g>
        <path
          d="M98 140 Q92 96 120 82 Q148 96 142 140 L132 148 L108 148 Z"
          fill={palette.armor}
          stroke={palette.primary}
          strokeWidth="2"
        />
        <path
          d="M120 82 C116 62 126 50 142 42 C134 60 136 72 128 84 Z"
          fill={palette.secondary}
          opacity="0.9"
        />
        <path
          d="M104 116 L136 116 L132 130 Q120 138 108 130 Z"
          fill="#05050a"
          stroke={palette.primary}
          strokeWidth="1"
        />
        <circle cx="113" cy="121" r="2.5" fill={palette.glow} />
        <circle cx="127" cy="121" r="2.5" fill={palette.glow} />
        <path d="M120 96 L124 104 L120 112 L116 104 Z" fill={palette.primary} />
      </g>
    )
  }

  if (archetype === 'netrunner') {
    return (
      <g>
        <path
          d="M94 140 Q86 92 120 78 Q154 92 146 140 Q134 150 120 148 Q106 150 94 140 Z"
          fill={palette.cloth}
          stroke={palette.primary}
          strokeWidth="1.5"
        />
        <path
          d="M100 114 Q120 104 140 114 L136 130 Q120 138 104 130 Z"
          fill="#05050a"
          stroke={palette.primary}
          strokeWidth="1"
        />
        <path d="M104 120 Q120 116 136 120" stroke={palette.glow} strokeWidth="3" opacity="0.9" />
        <circle cx="112" cy="124" r="2" fill={palette.secondary} />
        <circle cx="128" cy="124" r="2" fill={palette.secondary} />
        <path d="M120 80 L120 66" stroke={palette.primary} strokeWidth="2" />
        <circle cx="120" cy="63" r="4" fill={palette.glow} className="cq-eye" />
      </g>
    )
  }

  if (archetype === 'duelist') {
    return (
      <g>
        <ellipse cx="120" cy="102" rx="46" ry="9" fill={palette.armor} stroke={palette.primary} strokeWidth="1.5" />
        <path
          d="M104 104 Q100 128 112 142 L128 142 Q140 128 136 104 Z"
          fill={palette.cloth}
          stroke={palette.primary}
          strokeWidth="1.5"
        />
        <path d="M106 120 Q120 112 134 120 L130 132 Q120 138 110 132 Z" fill="#05050a" />
        <circle cx="114" cy="124" r="2.5" fill={palette.secondary} />
        <circle cx="126" cy="124" r="2.5" fill={palette.secondary} />
      </g>
    )
  }

  if (archetype === 'ranger') {
    return (
      <g>
        <path
          d="M98 138 Q94 98 120 84 Q146 98 142 138 Q132 148 120 146 Q108 148 98 138 Z"
          fill={palette.armor}
          stroke={palette.primary}
          strokeWidth="1.5"
        />
        <circle cx="111" cy="118" r="7" fill="#05050a" stroke={palette.primary} strokeWidth="1.5" />
        <circle cx="129" cy="118" r="7" fill="#05050a" stroke={palette.primary} strokeWidth="1.5" />
        <circle cx="111" cy="118" r="2.5" fill={palette.glow} />
        <circle cx="129" cy="118" r="2.5" fill={palette.glow} />
        <path d="M104 132 Q120 140 136 132" stroke={palette.secondary} strokeWidth="2" fill="none" />
      </g>
    )
  }

  return (
    <g>
      <path
        d="M96 140 Q90 94 120 80 Q150 94 144 140 Q132 150 120 148 Q108 150 96 140 Z"
        fill={palette.cloth}
        stroke={palette.primary}
        strokeWidth="1.5"
      />
      <path d="M104 118 Q120 110 136 118 L132 132 Q120 140 108 132 Z" fill="#05050a" />
      <circle cx="113" cy="123" r="2.5" fill={palette.glow} />
      <circle cx="127" cy="123" r="2.5" fill={palette.glow} />
    </g>
  )
}

function Weapon({
  kind,
  palette,
  uid,
}: {
  kind: WeaponKind
  palette: Palette
  uid: string
}) {
  const fill = `url(#${uid}-weapon)`
  if (kind === 'staff') {
    return (
      <g className="cq-weapon" transform="translate(168 200)">
        <rect x="-3" y="-116" width="6" height="196" rx="3" fill="#2a2230" stroke={palette.primary} strokeWidth="1.5" />
        <circle cx="0" cy="-122" r="15" fill={fill} stroke={palette.primary} strokeWidth="2" />
        <circle cx="0" cy="-122" r="6" fill="#ffffff" opacity="0.85" />
        <path d="M-14 -122 Q0 -142 14 -122" fill="none" stroke={palette.secondary} strokeWidth="2" />
        <path d="M-8 -100 L0 -92 L8 -100" fill="none" stroke={palette.primary} strokeWidth="2" />
      </g>
    )
  }

  if (kind === 'hammer') {
    return (
      <g className="cq-weapon" transform="translate(168 200)">
        <rect x="-3.5" y="-66" width="7" height="110" rx="3.5" fill="#2a2230" stroke={palette.primary} strokeWidth="1.5" />
        <rect x="-28" y="-92" width="56" height="32" rx="11" fill={fill} stroke={palette.primary} strokeWidth="2" />
        <rect x="-17" y="-101" width="34" height="10" rx="5" fill={palette.secondary} opacity="0.8" />
        <circle cx="0" cy="-76" r="5" fill={palette.primary} />
      </g>
    )
  }

  if (kind === 'daggers') {
    return (
      <g className="cq-weapon" transform="translate(168 200)">
        <path d="M0 0 L9 -44 L0 -58 L-9 -44 Z" fill={fill} stroke={palette.primary} strokeWidth="1.5" />
        <path d="M-16 8 L-7 -32 L-16 -46 L-25 -32 Z" fill={fill} stroke={palette.primary} strokeWidth="1.5" opacity="0.85" />
        <rect x="-5" y="-2" width="10" height="14" rx="5" fill="#1a1a22" stroke={palette.primary} />
        <rect x="-21" y="6" width="10" height="14" rx="5" fill="#1a1a22" stroke={palette.primary} />
      </g>
    )
  }

  return (
    <g className="cq-weapon" transform="translate(168 200)">
      <rect x="-5" y="-4" width="10" height="26" rx="5" fill="#1a1a22" stroke={palette.primary} strokeWidth="1.5" />
      <rect x="-15" y="-10" width="30" height="6" rx="3" fill={palette.primary} />
      <path d="M0 -10 L10 -78 L0 -98 L-10 -78 Z" fill={fill} stroke={palette.primary} strokeWidth="1.5" />
      <path d="M0 -20 L0 -88" stroke="#ffffff" strokeWidth="1.5" opacity="0.85" />
    </g>
  )
}

export function HeroAvatarSvg({
  hero,
  state = 'idle',
  side = 'left',
  variant = 'full',
  className = '',
}: HeroAvatarSvgProps) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '')
  const archetype = resolveArchetype(hero)
  const palette = PALETTES[archetype]
  const weapon = resolveWeapon(hero.signature_weapon)

  if (variant === 'crest') {
    return (
      <svg
        viewBox="0 0 96 108"
        className={className}
        role="img"
        aria-label={`${hero.username} crest`}
      >
        <defs>
          <linearGradient id={`${uid}-crest`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.primary} />
            <stop offset="100%" stopColor={palette.secondary} />
          </linearGradient>
          <clipPath id={`${uid}-crest-avatar`}>
            <circle cx="48" cy="43" r="21" />
          </clipPath>
        </defs>
        <path
          d="M48 4 L88 18 L84 62 Q72 92 48 104 Q24 92 12 62 L8 18 Z"
          fill={palette.armor}
          stroke={`url(#${uid}-crest)`}
          strokeWidth="2.5"
        />
        <circle cx="48" cy="43" r="24" fill="#05050a" stroke={palette.primary} strokeWidth="2" />
        <g clipPath={`url(#${uid}-crest-avatar)`}>
          <image
            href={hero.avatar_url}
            x="27"
            y="22"
            width="42"
            height="42"
            preserveAspectRatio="xMidYMid slice"
          />
        </g>
        <path d="M48 68 L54 78 L48 88 L42 78 Z" fill={palette.primary} />
        <circle cx="20" cy="30" r="3" fill={palette.secondary} opacity="0.8" />
        <circle cx="76" cy="34" r="2" fill={palette.primary} opacity="0.8" />
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 240 340"
      className={`cq-warrior cq-state-${state} cq-side-${side} cq-arch-${archetype} ${className}`}
      role="img"
      aria-label={`${hero.username} as ${hero.hero_class}`}
    >
      <defs>
        <linearGradient id={`${uid}-armor`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={palette.armor} />
          <stop offset="55%" stopColor={palette.cloth} />
          <stop offset="100%" stopColor={palette.armor} />
        </linearGradient>
        <linearGradient id={`${uid}-weapon`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={palette.primary} stopOpacity="0.2" />
          <stop offset="45%" stopColor={palette.primary} />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
        <radialGradient id={`${uid}-aura`}>
          <stop offset="0%" stopColor={palette.glow} stopOpacity="0.45" />
          <stop offset="70%" stopColor={palette.glow} stopOpacity="0.08" />
          <stop offset="100%" stopColor={palette.glow} stopOpacity="0" />
        </radialGradient>
        <filter id={`${uid}-glow`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={`${uid}-avatar`}>
          <circle cx="120" cy="188" r="23" />
        </clipPath>
      </defs>

      {/* Atmospheric aura */}
      <ellipse
        className="cq-aura"
        cx="120"
        cy="314"
        rx="96"
        ry="19"
        fill={palette.glow}
        opacity="0.22"
      />
      <circle cx="120" cy="180" r="112" fill={`url(#${uid}-aura)`} className="cq-aura" />

      <g className="cq-figure">
        <g className="cq-breathe">
          {/* Cape */}
          <path
            className="cq-cape"
            d="M94 150 C62 186 58 252 72 306 L100 294 L120 246 L140 294 L168 306 C182 252 178 186 146 150 Z"
            fill={palette.cloth}
            stroke={palette.primary}
            strokeWidth="1"
            opacity="0.9"
          />

          {/* Legs and boots */}
          <path d="M102 230 L96 300 L116 300 L118 238 Z" fill={`url(#${uid}-armor)`} stroke={palette.armor} />
          <path d="M138 230 L124 300 L144 300 L142 238 Z" fill={`url(#${uid}-armor)`} stroke={palette.armor} />
          <rect x="91" y="294" width="29" height="15" rx="7" fill={palette.armor} stroke={palette.primary} strokeWidth="1" />
          <rect x="120" y="294" width="29" height="15" rx="7" fill={palette.armor} stroke={palette.primary} strokeWidth="1" />

          {/* Torso */}
          <path
            d="M90 146 Q120 132 150 146 L158 206 Q120 232 82 206 Z"
            fill={`url(#${uid}-armor)`}
            stroke={palette.primary}
            strokeWidth="1.5"
          />
          <path d="M100 158 L140 158 L146 198 Q120 216 94 198 Z" fill="#05050a" opacity="0.45" />
          <rect x="90" y="212" width="60" height="12" rx="6" fill={palette.armor} stroke={palette.primary} strokeWidth="1" />
          <circle cx="120" cy="218" r="3.5" fill={palette.primary} />

          {/* Shoulders / pauldrons */}
          <path
            d="M87 150 Q70 145 64 162 L75 177 Q87 168 97 166 Z"
            fill={`url(#${uid}-armor)`}
            stroke={palette.primary}
            strokeWidth="1.5"
          />
          <path
            d="M153 150 Q170 145 176 162 L165 177 Q153 168 143 166 Z"
            fill={`url(#${uid}-armor)`}
            stroke={palette.primary}
            strokeWidth="1.5"
          />
          {archetype === 'paladin' && (
            <>
              <path d="M66 160 L54 150 L72 150 Z" fill={palette.primary} opacity="0.9" />
              <path d="M174 160 L186 150 L168 150 Z" fill={palette.primary} opacity="0.9" />
            </>
          )}
          {archetype === 'chronomancer' && (
            <>
              <circle cx="64" cy="160" r="5" fill="none" stroke={palette.primary} strokeWidth="1.5" className="cq-rune" />
              <circle cx="176" cy="160" r="5" fill="none" stroke={palette.secondary} strokeWidth="1.5" className="cq-rune" />
            </>
          )}

          {/* Arms and hands */}
          <path
            d="M90 154 C76 166 70 190 74 212 L88 210 C84 190 88 172 98 162 Z"
            fill={`url(#${uid}-armor)`}
            stroke={palette.primary}
            strokeWidth="1"
          />
          <path
            d="M150 154 C164 162 170 180 172 198 L160 204 C156 188 150 174 142 164 Z"
            fill={`url(#${uid}-armor)`}
            stroke={palette.primary}
            strokeWidth="1"
          />
          <circle cx="80" cy="214" r="7" fill={palette.armor} stroke={palette.primary} strokeWidth="1.5" />
          <circle cx="167" cy="200" r="8" fill={palette.armor} stroke={palette.primary} strokeWidth="1.5" />

          {/* Neck and head */}
          <rect x="112" y="136" width="16" height="14" rx="7" fill={palette.armor} />
          <Head archetype={archetype} palette={palette} />

          {/* Avatar crest */}
          <path
            d="M120 158 L154 170 L150 205 Q120 228 90 205 L86 170 Z"
            fill="#0a0a0f"
            stroke={palette.primary}
            strokeWidth="2"
            opacity="0.95"
          />
          <path d="M120 160 L148 170 L145 200 Q120 218 95 200 L92 170 Z" fill="none" stroke={palette.secondary} strokeWidth="0.8" opacity="0.7" />
          <circle cx="120" cy="188" r="25" fill="#05050a" stroke={palette.glow} strokeWidth="2" />
          <g clipPath={`url(#${uid}-avatar)`}>
            <image
              href={hero.avatar_url}
              x="97"
              y="165"
              width="46"
              height="46"
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
          <circle cx="120" cy="188" r="27" fill="none" stroke={palette.glow} strokeWidth="1" opacity="0.55" className="cq-ring" />

          {/* Class rune */}
          <g className="cq-rune" transform="translate(66 118)">
            <circle r="12" fill="none" stroke={palette.primary} strokeWidth="1.5" opacity="0.75" />
            <path d="M0 -7 L6 4 L-6 4 Z" fill={palette.primary} opacity="0.85" />
          </g>

          <Weapon kind={weapon} palette={palette} uid={uid} />

          {/* Floating sparks */}
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              className="cq-spark"
              cx={52 + i * 34}
              cy={92 + ((i * 41) % 150)}
              r={i % 2 === 0 ? 2.2 : 1.4}
              fill={i % 3 === 0 ? palette.secondary : palette.primary}
              style={{ animationDelay: `${i * 0.35}s` }}
            />
          ))}
        </g>
      </g>
    </svg>
  )
}
