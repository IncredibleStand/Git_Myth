import { useId } from 'react'

export type AvatarState =
  | 'idle'
  | 'attack'
  | 'hit'
  | 'victory'
  | 'defeat'
  | 'taunt'

export type AvatarSide = 'left' | 'right'

export type Archetype =
  | 'netrunner'
  | 'paladin'
  | 'chronomancer'
  | 'mecha'
  | 'ronin'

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
  alt?: boolean
  className?: string
}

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
  mecha: {
    primary: '#38e54d',
    secondary: '#2b35ff',
    armor: '#0f1a16',
    cloth: '#10201a',
    glow: '#38e54d',
  },
  ronin: {
    primary: '#ff3898',
    secondary: '#ff6319',
    armor: '#1a1014',
    cloth: '#2a1520',
    glow: '#ff3898',
  },
}

function paletteFor(archetype: Archetype, alt: boolean): Palette {
  const base = PALETTES[archetype]
  if (!alt) return base
  return {
    ...base,
    primary: base.secondary,
    secondary: base.primary,
    glow: base.secondary,
  }
}

export function resolveArchetype(hero: AvatarHero): Archetype {
  const text = `${hero.top_language} ${hero.hero_class}`.toLowerCase()
  if (/javascript|typescript|react|next|node|deno|vue|svelte|\bjs\b|\bts\b/.test(text)) {
    return 'netrunner'
  }
  if (/rust|\bc\b|c\+\+|golang|\bgo\b|zig|solidity|haskell/.test(text)) {
    return 'paladin'
  }
  if (/python|jupyter|django|flask|pandas|\bml\b|\bai\b|data/.test(text)) {
    return 'chronomancer'
  }
  if (/shell|bash|zsh|devops|docker|kubernetes|terraform|system|infra|ops/.test(text)) {
    return 'mecha'
  }
  return 'ronin'
}

function CrestAvatar({
  hero,
  uid,
  palette,
  flip,
}: {
  hero: AvatarHero
  uid: string
  palette: Palette
  flip: boolean
}) {
  return (
    <g>
      <path
        d="M120 158 L154 170 L150 205 Q120 228 90 205 L86 170 Z"
        fill="#0a0a0f"
        stroke={palette.primary}
        strokeWidth="2"
      />
      <path
        d="M120 160 L148 170 L145 200 Q120 218 95 200 L92 170 Z"
        fill="none"
        stroke={palette.secondary}
        strokeWidth="0.8"
        opacity="0.7"
      />
      <circle cx="120" cy="188" r="25" fill="#05050a" stroke={palette.glow} strokeWidth="2" />
      <g clipPath={`url(#${uid}-avatar)`}>
        <g transform={flip ? 'translate(240,0) scale(-1,1)' : undefined}>
          <image
            href={hero.avatar_url}
            x="97"
            y="165"
            width="46"
            height="46"
            preserveAspectRatio="xMidYMid slice"
          />
        </g>
      </g>
      <circle
        cx="120"
        cy="188"
        r="27"
        fill="none"
        stroke={palette.glow}
        strokeWidth="1"
        opacity="0.55"
        className="cq-ring"
      />
    </g>
  )
}

function Netrunner({ palette, uid }: { palette: Palette; uid: string }) {
  return (
    <g>
      <path
        className="cq-cape"
        d="M106 148 C80 158 62 190 56 228 C76 212 90 198 102 184 Z"
        fill={palette.secondary}
        opacity="0.85"
      />
      <path d="M104 234 L98 302 L118 302 L120 242 Z" fill={`url(#${uid}-armor)`} />
      <path d="M136 234 L126 302 L146 302 L144 242 Z" fill={`url(#${uid}-armor)`} />
      <rect x="93" y="296" width="29" height="14" rx="7" fill={palette.armor} stroke={palette.primary} />
      <rect x="122" y="296" width="29" height="14" rx="7" fill={palette.armor} stroke={palette.primary} />

      <path
        d="M97 148 L143 148 L150 210 L120 228 L90 210 Z"
        fill={`url(#${uid}-armor)`}
        stroke={palette.primary}
        strokeWidth="1.5"
      />
      <path d="M104 160 L136 160 M100 176 L140 176 M98 192 L142 192" stroke={palette.primary} strokeWidth="1" opacity="0.4" />
      <path d="M96 152 C82 168 76 190 80 214" fill="none" stroke={palette.armor} strokeWidth="12" strokeLinecap="round" />
      <path d="M144 152 C158 166 164 184 166 198" fill="none" stroke={palette.armor} strokeWidth="12" strokeLinecap="round" />
      <circle cx="81" cy="215" r="7" fill={palette.armor} stroke={palette.primary} />
      <circle cx="167" cy="199" r="8" fill={palette.armor} stroke={palette.primary} />

      <path
        d="M94 138 Q86 92 120 78 Q154 92 146 138 Q132 150 120 148 Q108 150 94 138 Z"
        fill={palette.cloth}
        stroke={palette.primary}
        strokeWidth="1.5"
      />
      <path d="M102 112 Q120 104 138 112 L134 128 Q120 136 106 128 Z" fill="#05050a" stroke={palette.primary} />
      <path d="M104 119 Q120 114 136 119" stroke={palette.glow} strokeWidth="3" opacity="0.9" />
      <circle cx="112" cy="123" r="2" fill={palette.secondary} />
      <circle cx="128" cy="123" r="2" fill={palette.secondary} />

      <g className="cq-weapon" transform="translate(167 199)">
        <path d="M0 0 L8 -38 L0 -50 L-8 -38 Z" fill={`url(#${uid}-weapon)`} stroke={palette.primary} strokeWidth="1.2" />
        <path d="M-13 6 L-6 -28 L-13 -40 L-20 -28 Z" fill={`url(#${uid}-weapon)`} stroke={palette.primary} strokeWidth="1.2" opacity="0.85" />
        <rect x="-4" y="-2" width="8" height="12" rx="4" fill="#1a1a22" />
        <rect x="-17" y="4" width="8" height="12" rx="4" fill="#1a1a22" />
      </g>
    </g>
  )
}

function Paladin({ palette, uid }: { palette: Palette; uid: string }) {
  return (
    <g>
      <path
        className="cq-cape"
        d="M92 150 C62 186 58 252 72 306 L100 294 L120 246 L140 294 L168 306 C182 252 178 186 148 150 Z"
        fill={palette.cloth}
        opacity="0.92"
      />
      <path d="M98 232 L92 302 L114 302 L116 240 Z" fill={`url(#${uid}-armor)`} stroke={palette.armor} />
      <path d="M142 232 L128 302 L150 302 L146 240 Z" fill={`url(#${uid}-armor)`} stroke={palette.armor} />
      <rect x="86" y="294" width="32" height="16" rx="8" fill={palette.armor} stroke={palette.primary} />
      <rect x="122" y="294" width="32" height="16" rx="8" fill={palette.armor} stroke={palette.primary} />

      <path
        d="M84 148 Q120 126 156 148 L164 214 Q120 240 76 214 Z"
        fill={`url(#${uid}-armor)`}
        stroke={palette.primary}
        strokeWidth="2"
      />
      <path d="M96 162 L144 162 L150 202 Q120 220 90 202 Z" fill="#05050a" opacity="0.35" />
      <rect x="84" y="212" width="72" height="14" rx="7" fill={palette.armor} stroke={palette.primary} />

      <path d="M66 156 Q44 158 40 180 L56 194 Q74 180 92 172 Z" fill={`url(#${uid}-armor)`} stroke={palette.primary} strokeWidth="1.5" />
      <path d="M174 156 Q196 158 200 180 L184 194 Q166 180 148 172 Z" fill={`url(#${uid}-armor)`} stroke={palette.primary} strokeWidth="1.5" />
      <path d="M42 170 L28 156 L50 154 Z" fill={palette.primary} />
      <path d="M198 170 L212 156 L190 154 Z" fill={palette.primary} />

      <path
        d="M98 140 Q92 96 120 82 Q148 96 142 140 L132 148 L108 148 Z"
        fill={palette.armor}
        stroke={palette.primary}
        strokeWidth="2"
      />
      <path d="M120 82 C116 62 126 50 142 42 C134 60 136 72 128 84 Z" fill={palette.secondary} />
      <path d="M104 116 L136 116 L132 130 Q120 138 108 130 Z" fill="#05050a" stroke={palette.primary} />
      <circle cx="113" cy="121" r="2.5" fill={palette.glow} />
      <circle cx="127" cy="121" r="2.5" fill={palette.glow} />
      <path d="M120 96 L124 104 L120 112 L116 104 Z" fill={palette.primary} />
      <path d="M96 112 Q78 96 64 100 Q82 112 88 128 Z" fill={palette.primary} opacity="0.8" />
      <path d="M144 112 Q162 96 176 100 Q158 112 152 128 Z" fill={palette.primary} opacity="0.8" />

      <path
        d="M46 168 Q82 158 98 176 L94 262 Q72 286 50 262 Z"
        fill={`url(#${uid}-armor)`}
        stroke={palette.primary}
        strokeWidth="2"
      />
      <path d="M72 186 L72 246 M58 204 L86 204" stroke={palette.primary} strokeWidth="5" strokeLinecap="round" />
      <circle cx="72" cy="204" r="9" fill="none" stroke={palette.secondary} strokeWidth="2" />

      <g className="cq-weapon" transform="translate(176 200) rotate(-8)">
        <rect x="-5" y="-6" width="10" height="28" rx="5" fill="#1a1a22" stroke={palette.primary} />
        <rect x="-18" y="-12" width="36" height="8" rx="4" fill={palette.primary} />
        <path d="M0 -12 L13 -104 L0 -130 L-13 -104 Z" fill={`url(#${uid}-weapon)`} stroke={palette.primary} strokeWidth="1.5" />
        <path d="M0 -24 L0 -116" stroke="#ffffff" strokeWidth="2" opacity="0.8" />
      </g>
    </g>
  )
}

function Chronomancer({ palette, uid }: { palette: Palette; uid: string }) {
  return (
    <g>
      <path
        className="cq-cape"
        d="M92 148 Q60 210 54 318 L186 318 Q180 210 148 148 Q120 132 92 148 Z"
        fill={palette.cloth}
        stroke={palette.primary}
        strokeWidth="1.5"
      />
      <path d="M84 318 Q120 292 156 318 Z" fill={palette.armor} />
      <path d="M92 160 Q120 148 148 160 L142 238 Q120 252 98 238 Z" fill={`url(#${uid}-armor)`} stroke={palette.secondary} strokeWidth="1" />
      <path d="M96 158 C80 176 68 202 62 232 L78 240 C82 210 92 184 104 168 Z" fill={`url(#${uid}-armor)`} />
      <path d="M144 158 C160 176 170 196 174 214 L160 222 C156 198 148 180 136 168 Z" fill={`url(#${uid}-armor)`} />

      <path
        d="M88 144 Q84 104 120 88 Q156 104 152 144 Q136 156 120 154 Q104 156 88 144 Z"
        fill={palette.cloth}
        stroke={palette.primary}
        strokeWidth="1.5"
      />
      <path d="M120 88 L96 44 Q120 26 144 44 Z" fill={palette.cloth} stroke={palette.primary} strokeWidth="1.5" />
      <ellipse cx="120" cy="94" rx="46" ry="9" fill={palette.armor} stroke={palette.primary} />
      <path d="M102 118 Q120 110 138 118 L134 134 Q120 142 106 134 Z" fill="#05050a" />
      <circle cx="112" cy="124" r="3" fill={palette.glow} className="cq-eye" />
      <circle cx="128" cy="124" r="3" fill={palette.glow} className="cq-eye" />
      <circle cx="120" cy="48" r="6" fill={palette.secondary} opacity="0.85" />

      <g className="cq-rune" transform="translate(70 120)">
        <circle r="12" fill="none" stroke={palette.primary} strokeWidth="1.5" />
        <path d="M0 -7 L6 4 L-6 4 Z" fill={palette.primary} />
      </g>
      <g className="cq-rune" transform="translate(188 158)">
        <circle r="9" fill="none" stroke={palette.secondary} strokeWidth="1.5" />
        <path d="M0 -5 L4 3 L-4 3 Z" fill={palette.secondary} />
      </g>

      <g className="cq-weapon" transform="translate(174 218)">
        <rect x="-3" y="-128" width="6" height="196" rx="3" fill="#2a2230" stroke={palette.primary} strokeWidth="1.5" />
        <circle cx="0" cy="-134" r="16" fill={`url(#${uid}-weapon)`} stroke={palette.primary} strokeWidth="2" />
        <circle cx="0" cy="-134" r="6" fill="#ffffff" opacity="0.85" />
        <path d="M-14 -134 Q0 -154 14 -134" fill="none" stroke={palette.secondary} strokeWidth="2" />
      </g>
    </g>
  )
}

function Mecha({ palette, uid }: { palette: Palette; uid: string }) {
  return (
    <g>
      <path d="M96 232 L90 300 L116 300 L118 240 Z" fill={`url(#${uid}-armor)`} stroke={palette.primary} />
      <path d="M144 232 L130 300 L156 300 L150 240 Z" fill={`url(#${uid}-armor)`} stroke={palette.primary} />
      <rect x="86" y="294" width="34" height="16" rx="7" fill={palette.armor} stroke={palette.primary} />
      <rect x="126" y="294" width="34" height="16" rx="7" fill={palette.armor} stroke={palette.primary} />
      <circle cx="108" cy="262" r="7" fill={palette.secondary} opacity="0.7" />
      <circle cx="138" cy="262" r="7" fill={palette.secondary} opacity="0.7" />

      <path
        d="M86 146 L154 146 L162 216 L120 236 L78 216 Z"
        fill={`url(#${uid}-armor)`}
        stroke={palette.primary}
        strokeWidth="2"
      />
      <rect x="94" y="160" width="52" height="40" rx="10" fill="#05050a" stroke={palette.primary} />
      <circle cx="110" cy="180" r="5" fill={palette.glow} className="cq-eye" />
      <circle cx="130" cy="180" r="5" fill={palette.glow} className="cq-eye" />
      <rect x="92" y="210" width="56" height="10" rx="5" fill={palette.secondary} opacity="0.8" />

      <path d="M84 150 L52 160 L48 196 L74 206 L94 178 Z" fill={`url(#${uid}-armor)`} stroke={palette.primary} strokeWidth="2" />
      <path d="M156 150 L188 160 L192 196 L166 206 L146 178 Z" fill={`url(#${uid}-armor)`} stroke={palette.primary} strokeWidth="2" />
      <path d="M52 150 L38 132 L62 138 Z" fill={palette.secondary} />
      <path d="M188 150 L202 132 L178 138 Z" fill={palette.secondary} />

      <path
        d="M98 138 Q96 98 120 86 Q144 98 142 138 L132 146 L108 146 Z"
        fill={palette.armor}
        stroke={palette.primary}
        strokeWidth="2"
      />
      <path d="M104 116 L136 116 L132 130 Q120 138 108 130 Z" fill="#05050a" stroke={palette.primary} />
      <circle cx="113" cy="121" r="2.5" fill={palette.glow} />
      <circle cx="127" cy="121" r="2.5" fill={palette.glow} />
      <path d="M120 86 L120 66" stroke={palette.primary} strokeWidth="2" />
      <circle cx="120" cy="63" r="4" fill={palette.glow} />

      <g className="cq-weapon" transform="translate(178 196)">
        <rect x="-12" y="-14" width="24" height="58" rx="10" fill={palette.armor} stroke={palette.primary} strokeWidth="2" />
        <rect x="-6" y="-30" width="12" height="20" rx="5" fill={palette.secondary} />
        <circle cx="0" cy="26" r="9" fill={`url(#${uid}-weapon)`} stroke={palette.primary} strokeWidth="1.5" />
      </g>
      <path d="M70 228 L60 252 L76 258 L86 236 Z" fill={palette.armor} stroke={palette.primary} />
    </g>
  )
}

function Ronin({ palette, uid }: { palette: Palette; uid: string }) {
  return (
    <g>
      <path
        className="cq-cape"
        d="M96 150 C72 180 64 236 70 304 L100 292 L120 248 L140 292 L170 304 C176 236 168 180 144 150 Z"
        fill={palette.cloth}
        opacity="0.9"
      />
      <path d="M102 232 L96 300 L118 300 L120 240 Z" fill={`url(#${uid}-armor)`} />
      <path d="M138 232 L126 300 L148 300 L144 240 Z" fill={`url(#${uid}-armor)`} />
      <rect x="92" y="294" width="30" height="15" rx="7" fill={palette.armor} stroke={palette.primary} />
      <rect x="122" y="294" width="30" height="15" rx="7" fill={palette.armor} stroke={palette.primary} />

      <path d="M92 146 L148 146 L156 210 L120 228 L84 210 Z" fill={`url(#${uid}-armor)`} stroke={palette.primary} strokeWidth="1.5" />
      <path d="M90 212 L150 212 L146 238 L120 246 L94 238 Z" fill={palette.armor} stroke={palette.primary} />
      {[0, 1, 2].map((row) => (
        <g key={row}>
          <path d={`M${94 + row * 2} ${218 + row * 9} L${146 - row * 2} ${218 + row * 9}`} stroke={palette.primary} strokeWidth="2" opacity="0.6" />
        </g>
      ))}
      <path d="M96 160 L144 160 L148 190 L120 202 L92 190 Z" fill={palette.secondary} opacity="0.35" />
      <path d="M96 152 C82 166 76 186 78 206" fill="none" stroke={palette.armor} strokeWidth="12" strokeLinecap="round" />
      <path d="M144 152 C158 164 164 180 166 196" fill="none" stroke={palette.armor} strokeWidth="12" strokeLinecap="round" />

      <ellipse cx="120" cy="96" rx="54" ry="10" fill={palette.armor} stroke={palette.primary} strokeWidth="1.5" />
      <path d="M120 96 L84 96 L120 44 L156 96 Z" fill={palette.cloth} stroke={palette.primary} strokeWidth="1.5" />
      <path d="M106 118 Q120 108 134 118 L130 134 Q120 142 110 134 Z" fill="#05050a" />
      <circle cx="114" cy="123" r="2.5" fill={palette.glow} />
      <circle cx="126" cy="123" r="2.5" fill={palette.glow} />
      <path d="M104 138 Q120 146 136 138" fill="none" stroke={palette.secondary} strokeWidth="2" />

      <g className="cq-weapon" transform="translate(166 198)">
        <rect x="-4" y="-4" width="8" height="26" rx="4" fill="#1a1a22" stroke={palette.primary} />
        <path d="M0 -4 Q34 -40 22 -100 Q10 -58 0 -4 Z" fill={`url(#${uid}-weapon)`} stroke={palette.primary} strokeWidth="1.5" />
        <path d="M4 -16 Q24 -44 18 -86" stroke="#ffffff" strokeWidth="1.5" opacity="0.75" fill="none" />
      </g>
    </g>
  )
}

export function HeroAvatarSvg({
  hero,
  state = 'idle',
  side = 'left',
  variant = 'full',
  alt = false,
  className = '',
}: HeroAvatarSvgProps) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '')
  const archetype = resolveArchetype(hero)
  const palette = paletteFor(archetype, alt)
  const flip = side === 'right'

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
        <clipPath id={`${uid}-avatar`}>
          <circle cx="120" cy="188" r="23" />
        </clipPath>
      </defs>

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
        <g transform={flip ? 'translate(240,0) scale(-1,1)' : undefined}>
          <g className="cq-breathe">
            {archetype === 'netrunner' && <Netrunner palette={palette} uid={uid} />}
            {archetype === 'paladin' && <Paladin palette={palette} uid={uid} />}
            {archetype === 'chronomancer' && <Chronomancer palette={palette} uid={uid} />}
            {archetype === 'mecha' && <Mecha palette={palette} uid={uid} />}
            {archetype === 'ronin' && <Ronin palette={palette} uid={uid} />}

            <CrestAvatar hero={hero} uid={uid} palette={palette} flip={flip} />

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
      </g>
    </svg>
  )
}
