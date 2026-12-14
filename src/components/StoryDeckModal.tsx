import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  VolumeX,
  X,
} from 'lucide-react'
import type { Hero } from '../types'
import { soundtrack, type TrackMode } from '../utils/soundtrack'
import { HeroCardPreview } from './HeroCardPreview'
import {
  CARD_THEMES,
  renderHeroCardCanvas,
  type CardAspect,
  type CardStyle,
} from '../utils/cardCanvas'

interface StoryDeckModalProps {
  hero: Hero
  onClose: () => void
  onBattleHero: (username: string) => void
}

const SLIDE_COUNT = 8
const SLIDE_DURATION_MS = 5500

function GhLink({
  username,
  children,
  className = '',
  arrow = false,
}: {
  username: string
  children: ReactNode
  className?: string
  arrow?: boolean
}) {
  return (
    <a
      href={`https://github.com/${username}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => event.stopPropagation()}
      className={`group/gh ${className}`}
      title={`Open @${username} on GitHub`}
    >
      {children}
      {arrow && (
        <span
          aria-hidden="true"
          className="ml-1 inline-block opacity-0 transition-opacity group-hover/gh:opacity-100"
        >
          ↗
        </span>
      )}
    </a>
  )
}

export function StoryDeckModal({
  hero,
  onClose,
  onBattleHero,
}: StoryDeckModalProps) {
  const [slide, setSlide] = useState(0)
  const [slideElapsedMs, setSlideElapsedMs] = useState(0)
  const [paused, setPaused] = useState(false)
  const [track, setTrack] = useState<TrackMode>('techno')
  const [copied, setCopied] = useState(false)
  const [copiedReadme, setCopiedReadme] = useState(false)
  const [cardStyle, setCardStyle] = useState<CardStyle>('BENTO')
  const [cardTheme, setCardTheme] = useState(CARD_THEMES[0].id)
  const [drawer, setDrawer] = useState<'none' | 'save' | 'share' | 'year'>('none')
  const [aspect, setAspect] = useState<CardAspect>('story')
  const [dragStartX, setDragStartX] = useState<number | null>(null)
  const [dragOffsetX, setDragOffsetX] = useState(0)
  const dragMovedRef = useRef(0)
  const gestureRef = useRef<{
    startX: number
    startY: number
    longPressed: boolean
    timer: number | null
  }>({ startX: 0, startY: 0, longPressed: false, timer: null })

  const activeTheme =
    CARD_THEMES.find((theme) => theme.id === cardTheme) ?? CARD_THEMES[0]
  const STYLES: CardStyle[] = ['BENTO', 'HEADLINE', 'POSTER', 'OG', 'BANNER']
  const styleIndex = STYLES.indexOf(cardStyle)
  const cycleStyle = (direction: number) => {
    setCardStyle(
      STYLES[(styleIndex + direction + STYLES.length) % STYLES.length]
    )
  }

  const selectCardStyle = (targetIndex: number) => {
    if (targetIndex === styleIndex) return
    if (dragMovedRef.current > 6) return
    const direction = targetIndex > styleIndex ? 1 : -1
    setDragOffsetX(direction * -44)
    window.setTimeout(() => {
      setCardStyle(STYLES[targetIndex])
      setDragOffsetX(0)
    }, 140)
  }

  const currentYear = {
    commits: hero.commits_2026,
    longest_streak: hero.longest_streak ?? 14,
    active_days: hero.active_days ?? 120,
    best_month: hero.best_month ?? 'August',
    best_day: hero.best_day ?? 'Thursday',
  }
  const previousYear = hero.stats_2025 ?? {
    commits: Math.max(8, Math.round(currentYear.commits * 0.42)),
    longest_streak: Math.max(2, Math.round(currentYear.longest_streak * 0.55)),
    active_days: Math.max(6, Math.round(currentYear.active_days * 0.55)),
    best_month: 'December',
    best_day: 'Thursday',
    stars: 0,
  }
  const growth = (previous: number, current: number) =>
    previous > 0 ? Math.round(((current - previous) / previous) * 100) : 100
  const growthRows = [
    {
      label: 'COMMITS',
      previous: previousYear.commits.toLocaleString(),
      current: currentYear.commits.toLocaleString(),
      pill: `+${growth(previousYear.commits, currentYear.commits)}%`,
      tone: 'bg-[#00FF00] text-[#09090b]',
    },
    {
      label: 'LONGEST STREAK',
      previous: `${previousYear.longest_streak}d`,
      current: `${currentYear.longest_streak}d`,
      pill: `+${growth(previousYear.longest_streak, currentYear.longest_streak)}%`,
      tone: 'bg-[#00FF00] text-[#09090b]',
    },
    {
      label: 'ACTIVE DAYS',
      previous: String(previousYear.active_days),
      current: String(currentYear.active_days),
      pill: `+${growth(previousYear.active_days, currentYear.active_days)}%`,
      tone: 'bg-[#00FF00] text-[#09090b]',
    },
    {
      label: 'BEST MONTH',
      previous: previousYear.best_month,
      current: currentYear.best_month,
      pill: 'SHIFTED',
      tone: 'bg-[#00FF00] text-[#09090b]',
    },
    {
      label: 'BEST DAY',
      previous: previousYear.best_day,
      current: currentYear.best_day,
      pill: 'SHIFTED',
      tone: 'bg-[#00FF00] text-[#09090b]',
    },
  ]

  const [previewDataUrl, setPreviewDataUrl] = useState('')

  useEffect(() => {
    let cancelled = false
    if (drawer !== 'save') {
      setPreviewDataUrl('')
      return
    }
    void renderHeroCardCanvas(hero, {
      style: cardStyle,
      theme: activeTheme,
      aspect,
    }).then((canvas) => {
      if (!cancelled) setPreviewDataUrl(canvas.toDataURL('image/png'))
    })
    return () => {
      cancelled = true
    }
  }, [drawer, hero, cardStyle, activeTheme, aspect])

  useEffect(() => {
    void soundtrack.start('techno')
    return () => {
      soundtrack.stop()
    }
  }, [])

  useEffect(() => {
    if (paused) {
      soundtrack.pause()
    } else {
      soundtrack.resume()
    }
  }, [paused])

  const cycleTrack = () => {
    const next: TrackMode =
      track === 'lofi'
        ? 'techno'
        : track === 'techno'
          ? 'acoustic'
          : track === 'acoustic'
            ? 'muted'
            : 'lofi'
    setTrack(next)
    void soundtrack.start(next)
  }

  const nextSlide = useCallback(() => {
    setSlideElapsedMs(0)
    setSlide((s) => (s < SLIDE_COUNT - 1 ? s + 1 : s))
  }, [])

  const prevSlide = useCallback(() => {
    setSlideElapsedMs(0)
    setSlide((s) => (s > 0 ? s - 1 : 0))
  }, [])

  const goToSlide = useCallback((index: number) => {
    setSlideElapsedMs(0)
    setSlide(Math.max(0, Math.min(SLIDE_COUNT - 1, index)))
  }, [])

  const beginGesture = (event: ReactPointerEvent<HTMLButtonElement>) => {
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Pointer capture is best-effort.
    }
    gestureRef.current.startX = event.clientX
    gestureRef.current.startY = event.clientY
    gestureRef.current.longPressed = false
    if (gestureRef.current.timer) {
      window.clearTimeout(gestureRef.current.timer)
    }
    gestureRef.current.timer = window.setTimeout(() => {
      gestureRef.current.longPressed = true
      setPaused(true)
    }, 520)
  }

  const endGesture = (
    event: ReactPointerEvent<HTMLButtonElement>,
    side: 'prev' | 'next'
  ) => {
    const { startX, startY, longPressed, timer } = gestureRef.current
    if (timer) window.clearTimeout(timer)
    gestureRef.current.timer = null
    if (longPressed) {
      gestureRef.current.longPressed = false
      return
    }
    const dx = event.clientX - startX
    const dy = event.clientY - startY
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) prevSlide()
      else nextSlide()
      return
    }
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      if (side === 'prev') prevSlide()
      else nextSlide()
    }
  }

  const cancelGesture = () => {
    if (gestureRef.current.timer) {
      window.clearTimeout(gestureRef.current.timer)
    }
    gestureRef.current.timer = null
    gestureRef.current.longPressed = false
  }

  useEffect(() => {
    if (paused || drawer !== 'none' || slide >= SLIDE_COUNT - 1) return
    const interval = window.setInterval(() => {
      setSlideElapsedMs((prev) => Math.min(SLIDE_DURATION_MS, prev + 50))
    }, 50)
    return () => window.clearInterval(interval)
  }, [slide, paused, drawer])

  useEffect(() => {
    if (slideElapsedMs < SLIDE_DURATION_MS) return
    setSlideElapsedMs(0)
    setSlide((s) => (s < SLIDE_COUNT - 1 ? s + 1 : s))
  }, [slideElapsedMs])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowRight') {
        nextSlide()
      } else if (e.key === 'ArrowLeft') {
        prevSlide()
      } else if (e.key === ' ') {
        e.preventDefault()
        setPaused((p) => !p)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, nextSlide, prevSlide])

  const copyShareLink = async () => {
    const url = `https://gitmyth.netlify.app/?u=${hero.username}`
    await navigator.clipboard.writeText(`Check out my 2026 GitMyth chronicle: ${url}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const trackLabel =
    track === 'lofi'
      ? 'LO-FI CHILL'
      : track === 'techno'
        ? 'TECHNO HOUSE'
        : track === 'acoustic'
          ? 'ACOUSTIC INDIE'
          : 'MUTED'

  const isPlayingAudio = track !== 'muted' && !paused

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/95 p-0 md:p-6">
      {/* You vs 2025 drawer */}
      {drawer === 'year' && (
        <div className="animate-slideDown fixed inset-x-0 top-0 z-50 mx-auto max-w-[440px] rounded-b-3xl bg-[#f5f4ef] p-6 text-black shadow-2xl transition-transform duration-300">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h3 className="font-display text-2xl font-extrabold leading-none">
                You vs 2025
              </h3>
              <div className="mt-2 font-mono text-[9px] font-bold uppercase tracking-wider text-black/50">
                2025 → 2026 • YEAR OVER YEAR
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawer('none')}
              aria-label="Close year comparison"
              className="ml-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/30"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div>
            {growthRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between border-b border-black/10 py-2.5 last:border-b-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[8px] font-bold uppercase tracking-wider text-black/45">
                    {row.label}
                  </div>
                  <div className="mt-0.5 flex items-baseline font-display text-sm font-extrabold">
                    <span className="text-black/40">{row.previous}</span>
                    <span className="mx-1.5 text-black/30">→</span>
                    <span>{row.current}</span>
                  </div>
                </div>
                <span
                  className={`ml-2 shrink-0 rounded-full px-2.5 py-1 font-mono text-[9px] font-black ${row.tone}`}
                >
                  {row.pill}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Left Arrow */}
      {slide !== SLIDE_COUNT - 1 && (
        <button
          type="button"
          onClick={prevSlide}
          disabled={slide === 0}
          aria-label="Previous Slide"
          className="hidden sm:flex w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-25 text-white items-center justify-center mr-5 cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}

      {/* Mobile-Aspect Story Card */}
      <div
        className="fixed inset-0 z-40 h-[100dvh] w-full overflow-hidden bg-[#0B0B0E] select-none md:relative md:inset-auto md:z-auto md:my-auto md:h-[760px] md:w-[420px] md:max-w-[420px] md:rounded-[32px] md:shadow-2xl"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {/* Top Story Chrome */}
        <div className="absolute top-0 left-0 right-0 z-30 p-4">
          {/* 8 Segmented Progress Bars */}
          <div className="mb-1 flex items-center">
            {Array.from({ length: SLIDE_COUNT }).map((_, idx) => {
              const isCompleted = idx < slide
              const isActive = idx === slide
              const width = isCompleted
                ? '100%'
                : isActive
                  ? slide === SLIDE_COUNT - 1
                    ? '100%'
                    : `${Math.min(100, (slideElapsedMs / SLIDE_DURATION_MS) * 100)}%`
                  : '0%'
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`flex-1 cursor-pointer py-2.5 ${idx < SLIDE_COUNT - 1 ? 'mr-1' : ''
                    }`}
                >
                  <span className="block h-1 overflow-hidden rounded-full bg-black/25">
                    <span className="block h-full bg-white" style={{ width }} />
                  </span>
                </button>
              )
            })}
          </div>

          {/* Header Row */}
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/75 text-white">
              GITMYTH &apos;26
            </span>
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play' : 'Pause'}
                className="w-7 h-7 rounded-full bg-black/75 text-white flex items-center justify-center mr-1.5 cursor-pointer"
              >
                {paused ? (
                  <Play className="w-3.5 h-3.5" />
                ) : (
                  <Pause className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={cycleTrack}
                className="px-3 py-1 rounded-full bg-black/75 text-white font-mono text-[10px] font-bold uppercase flex items-center cursor-pointer"
              >
                {track === 'muted' ? (
                  <VolumeX className="w-3 h-3 mr-1.5" />
                ) : (
                  <span className="inline-flex items-end h-3 mr-2">
                    <span
                      className={`w-[2px] bg-white rounded-full mr-[2px] ${isPlayingAudio ? 'eq-bar-1' : 'h-1.5'
                        }`}
                    />
                    <span
                      className={`w-[2px] bg-white rounded-full mr-[2px] ${isPlayingAudio ? 'eq-bar-2' : 'h-2.5'
                        }`}
                    />
                    <span
                      className={`w-[2px] bg-white rounded-full ${isPlayingAudio ? 'eq-bar-3' : 'h-1.5'
                        }`}
                    />
                  </span>
                )}
                {trackLabel}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Story Deck"
                className="ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Full-Height Left / Right Tap Zones */}
        <button
          type="button"
          aria-label="Previous Slide"
          onPointerDown={beginGesture}
          onPointerUp={(event) => endGesture(event, 'prev')}
          onPointerCancel={cancelGesture}
          className="absolute inset-y-16 left-0 z-20 w-[30%] cursor-pointer touch-pan-y bg-transparent"
        />
        <button
          type="button"
          aria-label="Next Slide"
          onPointerDown={beginGesture}
          onPointerUp={(event) => endGesture(event, 'next')}
          onPointerCancel={cancelGesture}
          className="absolute inset-y-16 right-0 z-20 w-[70%] cursor-pointer touch-pan-y bg-transparent"
        />

        {/* SLIDE 1: Electric Green */}
        {slide === 0 && (
          <div
            key={`${hero.username}-0`}
            className="w-full h-full bg-[#00FF00] text-[#09090b] p-7 pt-20 flex flex-col justify-between relative overflow-hidden"
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.14]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(9,9,11,0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(9,9,11,0.55) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
                maskImage: 'linear-gradient(to bottom, black, transparent 85%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, black, transparent 85%)',
              }}
            />
            <div className="jelly-drop relative z-10 font-mono text-xs font-bold uppercase tracking-widest">
              @{hero.username} • 2026 EDITION
            </div>
            <div className="relative z-10">
              <div className="-ml-1">
                <div className="jelly-left jelly-delay-1 font-display text-[clamp(6.5rem,24vw,9.5rem)] font-extrabold leading-[0.82] tracking-tighter">
                  20
                </div>
                <div className="jelly-right jelly-delay-1 -mt-3 font-display text-[clamp(6.5rem,24vw,9.5rem)] font-extrabold leading-[0.82] tracking-tighter text-right -mr-1 sm:-mt-4">
                  26
                </div>
              </div>
              <h2 className="jelly-br jelly-delay-2 mt-5 max-w-[16rem] font-display text-xl font-extrabold leading-tight sm:text-2xl">
                Ready to rewind your 2026?
              </h2>
            </div>
            <div className="jelly-rise jelly-delay-3 relative z-10 inline-block self-start rounded-full bg-[#09090b] px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-white">
              Your Year in Code
            </div>
          </div>
        )}

        {/* SLIDE 2: Electric Cyan */}
        {slide === 1 && (
          <div
            key={`${hero.username}-1`}
            className="w-full h-full bg-[#00E5FF] text-black p-7 pt-20 flex flex-col justify-between relative overflow-hidden"
          >
            <div className="relative z-30 mt-4">
              <div className="jelly-tl relative z-30 inline-block p-1.5 bg-white rounded-3xl shadow-lg -rotate-3 mb-6">
                <GhLink username={hero.username} className="relative z-30 block">
                  <img
                    src={hero.avatar_url}
                    alt={hero.username}
                    draggable={false}
                    className="w-24 h-24 rounded-2xl object-cover"
                  />
                </GhLink>
              </div>
              <h2 className="jelly-right jelly-delay-1 relative z-30 font-display text-[clamp(1.2rem,5.4vw,1.95rem)] font-extrabold tracking-tight leading-tight mb-3 break-words max-w-full">
                Hey,{' '}
                <GhLink
                  username={hero.username}
                  arrow
                  className="relative z-30 inline hover:underline hover:decoration-2 hover:underline-offset-4"
                >
                  @{hero.username}
                </GhLink>
              </h2>
              <p className="jelly-rise jelly-delay-2 text-lg font-bold leading-snug">
                You shipped {hero.commits_2026} commits across {hero.public_repos}{' '}
                repos in 2026.
              </p>
            </div>

            <div className="relative z-10">
              <div className="flex items-stretch">
                {[
                  {
                    label: 'ACTIVE DAYS',
                    value: String(hero.active_days ?? 120),
                  },
                  { label: 'TOP LANGUAGE', value: hero.top_language },
                  { label: 'BEST MONTH', value: hero.best_month ?? 'August' },
                ].map((metric, index) => (
                  <div
                    key={metric.label}
                    className={`flex-1 ${index < 2 ? 'mr-1.5' : ''}`}
                  >
                    <div className="h-full rounded-2xl bg-[#070709] p-2.5 text-[#00E5FF]">
                      <div className="font-mono text-[7px] font-bold uppercase tracking-wider text-[#00E5FF]/70">
                        {metric.label}
                      </div>
                      <div className="mt-1 break-words font-display text-[11px] font-extrabold leading-tight text-white sm:text-sm">
                        {metric.value}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 rounded-xl bg-[#070709]/90 p-2">
                <div
                  className="grid"
                  style={{
                    gridTemplateColumns: 'repeat(26, minmax(0, 1fr))',
                  }}
                >
                  {Array.from({ length: 78 }).map((_, index) => (
                    <span key={index} className="p-[1px]">
                      <span
                        className="block aspect-square rounded-[1px]"
                        style={{
                          backgroundColor: '#00E5FF',
                          opacity: 0.08 + (((index * 7) % 5) / 5) * 0.6,
                        }}
                      />
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="jelly-br jelly-delay-3 relative z-10 self-end px-4 py-2.5 rounded-2xl bg-[#09090b] text-white font-mono text-xs font-bold uppercase">
              {hero.followers} Followers • {hero.top_language}
            </div>
          </div>
        )}

        {/* SLIDE 3: Royal Blue */}
        {slide === 2 && (
          <div
            key={`${hero.username}-2`}
            className="w-full h-full bg-[#2b35ff] text-white p-7 pt-20 flex flex-col justify-between"
          >
            <div className="jelly-drop font-mono text-xs font-bold uppercase tracking-widest text-[#00FF00]">
              2026 SHIPPING OUTPUT
            </div>
            <div>
              <div className="jelly-snap jelly-delay-1 font-display text-[6.5rem] sm:text-[8rem] font-extrabold text-[#00FF00] tracking-tighter leading-[0.88] mb-3">
                {hero.commits_2026}
              </div>
              <div className="jelly-right jelly-delay-2 font-display text-2xl font-extrabold mb-6">
                commits shipped.
              </div>
              <div className="jelly-left jelly-delay-2 inline-block px-3.5 py-1.5 rounded-full bg-[#09090b] text-[#00FF00] font-mono text-xs font-bold uppercase">
                TOP WEAPON: {hero.top_language}
              </div>
            </div>
            <div className="jelly-rise jelly-delay-3 flex items-center">
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  className={`flex-1 h-4 rounded-md bg-[#00FF00] ${i < 9 ? 'mr-1' : ''
                    }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* SLIDE 4: Hot Pink */}
        {slide === 3 && (
          <div
            key={`${hero.username}-3`}
            className="w-full h-full bg-[#ff3898] text-[#09090b] p-7 pt-20 sm:px-8 flex flex-col justify-between relative overflow-hidden"
          >
            <div className="pointer-events-none absolute -right-10 top-24 -rotate-12 text-5xl font-black uppercase opacity-10 whitespace-nowrap">
              commit git commit
            </div>
            <div className="jelly-right font-mono text-xs font-bold uppercase tracking-widest">
              YOUR 2026 RPG CLASS
            </div>
            <div>
              <h2
                className={`jelly-swirl jelly-delay-1 font-display ${hero.hero_class.length > 10
                  ? 'text-[28px] sm:text-[34px]'
                  : 'text-4xl sm:text-5xl'
                  } font-black uppercase tracking-tight leading-[1.08] max-w-full break-words mb-3`}
              >
                {hero.hero_class}
              </h2>
              <p className="jelly-br jelly-delay-2 text-lg font-bold italic">
                &ldquo;{hero.hero_title}&rdquo;
              </p>
            </div>
            <div className="jelly-rise jelly-delay-3 self-start px-3.5 py-1.5 rounded-full bg-[#ff6319] text-[#09090b] font-mono text-xs font-bold uppercase">
              Guild Rank: Level {hero.level}
            </div>
          </div>
        )}

        {/* SLIDE 5: Vibrant Orange */}
        {slide === 4 && (
          <div
            key={`${hero.username}-4`}
            className="w-full h-full bg-[#ff6319] text-[#09090b] p-7 pt-20 flex flex-col justify-between"
          >
            <div>
              <div className="jelly-tl font-mono text-xs font-bold uppercase tracking-widest mb-2">
                COMBAT ATTRIBUTES
              </div>
              <div className="jelly-snap jelly-delay-1 font-display text-[5.5rem] sm:text-[7rem] font-extrabold leading-[0.88] tracking-tighter">
                LVL {hero.level}
              </div>
              <div className="jelly-right jelly-delay-2 font-mono text-xs font-bold mt-2">
                {hero.xp.toLocaleString()} XP
              </div>
            </div>

            <div className="jelly-left jelly-delay-2 space-y-3">
              {[
                { label: 'ATTACK', val: hero.attack },
                { label: 'DEFENSE', val: hero.defense },
                { label: 'SPEED', val: hero.speed },
              ].map((s) => (
                <div key={s.label}>
                  <div className="flex justify-between font-mono text-xs font-bold mb-1">
                    <span>{s.label}</span>
                    <span>{s.val}/99</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-white/40 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#09090b]"
                      style={{ width: `${Math.min(100, Math.max(0, s.val))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="jelly-rise jelly-delay-3 p-3.5 rounded-2xl bg-white font-mono text-xs font-bold">
              SIGNATURE WEAPON: {hero.signature_weapon}
            </div>
          </div>
        )}

        {/* SLIDE 6: Soft Lavender */}
        {slide === 5 && (
          <div
            key={`${hero.username}-5`}
            className="w-full h-full bg-[#cbb2fe] text-[#09090b] p-7 pt-20 flex flex-col justify-between relative overflow-hidden"
          >
            <div className="jelly-tl font-mono text-xs font-bold uppercase tracking-widest">
              2026 HERO&apos;S SAGA
            </div>
            <div
              className="jelly-swirl jelly-delay-1 font-display text-4xl font-extrabold uppercase leading-[0.95] select-none"
              style={{
                WebkitTextStroke: '1.5px #09090b',
                color: 'transparent',
              }}
            >
              <div>Build</div>
              <div>Ship</div>
              <div>Merge</div>
              <div>Deploy</div>
            </div>
            <div className="jelly-rise jelly-delay-2 p-4 rounded-2xl bg-white shadow-md">
              <p className="text-sm font-semibold leading-relaxed">
                {hero.saga}
              </p>
            </div>
            <div className="jelly-drop jelly-delay-3 font-mono text-[11px] font-bold uppercase">
              Chapter 2026 Complete
            </div>
          </div>
        )}

        {/* SLIDE 7: Editorial Quote & Prophecy Spread */}
        {slide === 6 && (
          <div
            key={`${hero.username}-6`}
            className="w-full h-full bg-[#ff4d4d] text-black p-7 pt-20 flex flex-col justify-between relative overflow-hidden"
          >
            <div className="jelly-drop font-mono text-xs font-bold uppercase tracking-widest text-[#09090b]">
              THE DUNGEON MASTER&apos;S ROAST
            </div>

            <div className="jelly-swirl jelly-delay-1 mt-4">
              <div className="font-['Playfair_Display'] text-[5.5rem] font-bold italic leading-[0.6] text-black/30">
                “
              </div>
              <p className="-mt-5 font-['Playfair_Display'] text-2xl font-bold italic leading-snug text-black sm:text-3xl">
                {hero.roast}
              </p>
            </div>

            <div className="jelly-br jelly-delay-2 my-6 border-t-2 border-dashed border-black/30" />

            <div className="jelly-br jelly-delay-3 relative z-30 ml-auto w-[94%] -rotate-1 rounded-2xl border-l-4 border-[#00FF00] bg-[#070709] p-5 text-white shadow-[0_18px_50px_rgba(0,0,0,0.35)]">
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.25em] text-[#00FF00]">
                2027 Prophecy
              </div>
              <p className="mt-2 font-display text-base font-bold leading-relaxed text-white sm:text-lg">
                {hero.quest_2027}
              </p>
            </div>
          </div>
        )}

        {/* SLIDE 8: Multi-Style Collectible Final Card */}
        {slide === 7 && (
          <div
            key={`${hero.username}-7`}
            className="w-full h-full bg-[#09090b] text-white p-5 pt-16 flex flex-col justify-between overflow-y-auto relative z-30"
          >
            <div className="jelly-drop flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={prevSlide}
                className="font-mono text-[10px] font-bold uppercase text-zinc-200 hover:text-white cursor-pointer"
              >
                ← BACK
              </button>
              <span className="font-mono text-[10px] text-zinc-300">
                SWIPE FOR STYLES ↔
              </span>
            </div>

            {/* Card Style Carousel */}
            <div
              className="jelly-zoomSnap jelly-delay-1 touch-pan-y select-none"
              onPointerDown={(event) => {
                event.stopPropagation()
                try {
                  event.currentTarget.setPointerCapture(event.pointerId)
                } catch {
                  // Synthetic pointers may not support capture.
                }
                dragMovedRef.current = 0
                setDragStartX(event.clientX)
                setDragOffsetX(0)
              }}
              onPointerMove={(event) => {
                if (dragStartX === null) return
                dragMovedRef.current = Math.abs(event.clientX - dragStartX)
                setDragOffsetX(event.clientX - dragStartX)
              }}
              onPointerUp={(event) => {
                event.stopPropagation()
                if (dragStartX === null) return
                try {
                  event.currentTarget.releasePointerCapture(event.pointerId)
                } catch {
                  // Synthetic pointers may not support capture.
                }
                const delta = event.clientX - dragStartX
                if (Math.abs(delta) > 35) {
                  cycleStyle(delta < 0 ? 1 : -1)
                }
                setDragStartX(null)
                setDragOffsetX(0)
              }}
              onPointerCancel={() => {
                setDragStartX(null)
                setDragOffsetX(0)
              }}
              onClick={(event) => event.stopPropagation()}
            >
              <div
                className="relative overflow-hidden"
                style={{
                  transform: `translateX(${dragOffsetX * 0.22}px)`,
                  transition:
                    dragStartX === null
                      ? 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)'
                      : 'none',
                }}
              >
                <div className="relative z-30 mx-auto w-[82%] cursor-grab active:cursor-grabbing">
                  <HeroCardPreview
                    hero={hero}
                    style={cardStyle}
                    theme={activeTheme}
                  />
                </div>
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Show ${STYLES[(styleIndex - 1 + STYLES.length) % STYLES.length]} card`}
                  onPointerDown={(event) => event.stopPropagation()}
                  onPointerUp={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.stopPropagation()
                    selectCardStyle(
                      (styleIndex - 1 + STYLES.length) % STYLES.length
                    )
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      selectCardStyle(
                        (styleIndex - 1 + STYLES.length) % STYLES.length
                      )
                    }
                  }}
                  className="pointer-events-auto absolute left-0 top-0 z-20 w-[82%] -translate-x-[64%] scale-90 cursor-pointer opacity-45 transition-all hover:scale-[0.94] hover:opacity-95"
                >
                  <HeroCardPreview
                    hero={hero}
                    style={
                      STYLES[(styleIndex - 1 + STYLES.length) % STYLES.length]
                    }
                    theme={activeTheme}
                  />
                </div>
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Show ${STYLES[(styleIndex + 1) % STYLES.length]} card`}
                  onPointerDown={(event) => event.stopPropagation()}
                  onPointerUp={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.stopPropagation()
                    selectCardStyle((styleIndex + 1) % STYLES.length)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      selectCardStyle((styleIndex + 1) % STYLES.length)
                    }
                  }}
                  className="pointer-events-auto absolute right-0 top-0 z-20 w-[82%] translate-x-[64%] scale-90 cursor-pointer opacity-45 transition-all hover:scale-[0.94] hover:opacity-95"
                >
                  <HeroCardPreview
                    hero={hero}
                    style={STYLES[(styleIndex + 1) % STYLES.length]}
                    theme={activeTheme}
                  />
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-center">
                {STYLES.map((st, index) => (
                  <button
                    key={st}
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      selectCardStyle(index)
                    }}
                    className={`mr-1.5 h-1.5 rounded-full transition-all last:mr-0 cursor-pointer ${cardStyle === st
                      ? 'w-5 bg-white'
                      : 'w-1.5 bg-zinc-600 hover:bg-zinc-400'
                      }`}
                    aria-label={st}
                  />
                ))}
              </div>
              <div className="mt-1 text-center font-mono text-[10px] text-zinc-200">
                {cardStyle}
              </div>

              <div className="mt-2 flex items-center justify-center">
                {CARD_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      setCardTheme(theme.id)
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                    aria-label={theme.name}
                    className={`relative z-20 mr-2 h-6 w-6 rounded-full last:mr-0 cursor-pointer transition-transform ${cardTheme === theme.id
                      ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#09090b]'
                      : ''
                      }`}
                    style={{ backgroundColor: theme.accent }}
                  />
                ))}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="jelly-rise jelly-delay-2 mt-2">
              <div className="mb-2.5 grid w-full grid-cols-2">
                <button
                  type="button"
                  onClick={() => setDrawer('share')}
                  className="py-2.5 rounded-full font-mono text-xs font-bold uppercase flex items-center justify-center mr-1.5 cursor-pointer"
                  style={{
                    backgroundColor: activeTheme.accent,
                    color: activeTheme.accentText,
                  }}
                >
                  Share
                </button>
                <button
                  type="button"
                  onClick={() => setDrawer('save')}
                  className="py-2.5 rounded-full border border-zinc-600 text-white font-mono text-xs font-bold uppercase flex items-center justify-center ml-1.5 cursor-pointer hover:border-white"
                >
                  Save image
                </button>
              </div>

              <div className="grid w-full grid-cols-3 font-mono text-[10px] text-zinc-200 sm:text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setSlide(0)
                    setSlideElapsedMs(0)
                  }}
                  className="mr-1 flex w-full items-center justify-center whitespace-nowrap rounded-full border border-white/15 px-2 py-2.5 tracking-wider hover:border-white hover:text-white cursor-pointer sm:px-4"
                >
                  ↻ REPLAY
                </button>
                <button
                  type="button"
                  onClick={() => setDrawer('year')}
                  className="mx-1 flex w-full items-center justify-center whitespace-nowrap rounded-full border border-white/15 px-2 py-2.5 tracking-wider hover:border-white hover:text-white cursor-pointer sm:px-4"
                >
                  YOU VS 2025
                </button>
                <button
                  type="button"
                  onClick={() => onBattleHero(hero.username)}
                  className="ml-1 flex w-full items-center justify-center whitespace-nowrap rounded-full border border-[#00FF00]/40 px-2 py-2.5 font-bold tracking-wider text-[#00FF00] hover:bg-[#00FF00] hover:text-[#09090b] cursor-pointer sm:px-4"
                >
                  VS FRIEND
                </button>
              </div>
            </div>

            {/* Top-Sliding Save Image Drawer */}
            {drawer === 'save' && (
              <div className="absolute inset-x-0 top-0 z-40 bg-[#f5f4ef] text-[#09090b] rounded-b-[36px] p-5 shadow-2xl animate-slideDown">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xl font-black">Save image</h3>
                  <button
                    type="button"
                    onClick={() => setDrawer('none')}
                    className="w-8 h-8 rounded-full border border-[#09090b] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-2xl bg-zinc-200 p-3 flex items-center justify-center mb-3">
                  {previewDataUrl && (
                    <img
                      src={previewDataUrl}
                      alt="Card preview"
                      className="max-h-[240px] w-auto rounded-xl shadow-lg object-contain"
                    />
                  )}
                </div>

                <div className="grid grid-cols-3 mb-2">
                  {(
                    [
                      { id: 'story', label: 'Story', sub: '9:16 • 1080×1920' },
                      { id: 'square', label: 'Square', sub: '1:1 • 1080×1080' },
                      { id: 'wide', label: 'Wide', sub: '4:3 • 1440×1080' },
                    ] as const
                  ).map((opt, i) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAspect(opt.id)}
                      className={`p-2 rounded-2xl border text-center cursor-pointer ${i < 2 ? 'mr-1.5' : ''
                        } ${aspect === opt.id
                          ? 'bg-[#09090b] text-white border-[#09090b]'
                          : 'bg-white text-[#09090b] border-zinc-300'
                        }`}
                    >
                      <div className="font-bold text-xs">{opt.label}</div>
                      <div className="font-mono text-[8px] opacity-75">
                        {opt.sub}
                      </div>
                    </button>
                  ))}
                </div>

                <p className="text-center text-[11px] text-zinc-600 mb-3">
                  {aspect === 'story'
                    ? 'Best for Instagram and TikTok stories.'
                    : aspect === 'square'
                      ? 'Best for Instagram and LinkedIn posts.'
                      : 'Best for X, Facebook and slides.'}
                </p>

                <button
                  type="button"
                  onClick={async () => {
                    const canvas = await renderHeroCardCanvas(hero, {
                      style: cardStyle,
                      theme: activeTheme,
                      aspect,
                    })
                    const link = document.createElement('a')
                    link.download = `gitmyth-2026-${hero.username}-${aspect}.png`
                    link.href = canvas.toDataURL('image/png')
                    link.click()
                  }}
                  className="w-full py-2.5 rounded-full bg-[#09090b] text-[#00FF00] font-mono text-xs font-bold uppercase mb-2 cursor-pointer"
                >
                  Download {aspect} image
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const canvas = await renderHeroCardCanvas(hero, {
                      style: cardStyle,
                      theme: activeTheme,
                      aspect,
                    })
                    canvas.toBlob(async (blob) => {
                      if (!blob) return
                      const file = new File(
                        [blob],
                        `gitmyth-${hero.username}.png`,
                        { type: 'image/png' }
                      )
                      if (
                        navigator.share &&
                        navigator.canShare?.({ files: [file] })
                      ) {
                        await navigator.share({
                          title: `My 2026 GitMyth — @${hero.username}`,
                          files: [file],
                        })
                      } else {
                        const link = document.createElement('a')
                        link.download = `gitmyth-2026-${hero.username}-${aspect}.png`
                        link.href = canvas.toDataURL('image/png')
                        link.click()
                      }
                    })
                  }}
                  className="w-full py-2.5 rounded-full border border-[#09090b] bg-white text-[#09090b] font-mono text-xs font-bold uppercase cursor-pointer"
                >
                  Share image via system share...
                </button>
              </div>
            )}

            {/* Top-Sliding Share Drawer */}
            {drawer === 'share' && (
              <div className="absolute inset-x-0 top-0 z-40 bg-[#f5f4ef] text-[#09090b] rounded-b-[36px] p-5 shadow-2xl animate-slideDown">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xl font-black">Share</h3>
                  <button
                    type="button"
                    onClick={() => setDrawer('none')}
                    className="w-8 h-8 rounded-full border border-[#09090b] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="font-mono text-[10px] font-bold uppercase text-zinc-500 mb-2">
                  POST YOUR LINK
                </div>
                <div className="grid grid-cols-3 mb-3">
                  {[
                    {
                      name: 'X',
                      url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(
                        `Check out my 2026 GitMyth chronicle: ${hero.hero_class} (${hero.commits_2026} commits)!`
                      )}&url=${encodeURIComponent(
                        `https://gitmyth.netlify.app/?u=${hero.username}`
                      )}`,
                    },
                    {
                      name: 'LinkedIn',
                      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                        `https://gitmyth.netlify.app/?u=${hero.username}`
                      )}`,
                    },
                    {
                      name: 'WhatsApp',
                      url: `https://wa.me/?text=${encodeURIComponent(
                        `Check out my 2026 GitMyth chronicle: https://gitmyth.netlify.app/?u=${hero.username}`
                      )}`,
                    },
                    {
                      name: 'Reddit',
                      url: `https://www.reddit.com/submit?url=${encodeURIComponent(
                        `https://gitmyth.netlify.app/?u=${hero.username}`
                      )}&title=${encodeURIComponent(
                        `My 2026 GitMyth — ${hero.hero_class}`
                      )}`,
                    },
                    {
                      name: 'Threads',
                      url: `https://threads.net/intent/post?text=${encodeURIComponent(
                        `Check out my 2026 GitMyth chronicle: https://gitmyth.netlify.app/?u=${hero.username}`
                      )}`,
                    },
                    {
                      name: 'Bluesky',
                      url: `https://bsky.app/intent/compose?text=${encodeURIComponent(
                        `Check out my 2026 GitMyth chronicle: ${hero.hero_class} (${hero.commits_2026} commits) https://gitmyth.netlify.app/?u=${hero.username}`
                      )}`,
                    },
                  ].map((s, i) => (
                    <a
                      key={s.name}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`py-1.5 rounded-full border border-[#09090b] bg-white hover:bg-[#09090b] hover:text-white text-center font-mono text-[11px] font-bold mb-1.5 ${i % 3 !== 2 ? 'mr-1.5' : ''
                        }`}
                    >
                      {s.name}
                    </a>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void copyShareLink()}
                  className="w-full py-2.5 rounded-full font-mono text-xs font-bold uppercase mb-3 cursor-pointer"
                  style={{
                    backgroundColor: activeTheme.accent,
                    color: activeTheme.accentText,
                  }}
                >
                  {copied ? 'Copied!' : 'Copy link'}
                </button>

                <div className="font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1.5">
                  EMBED ON GITHUB
                </div>
                <div className="flex items-center">
                  <div className="flex-1 px-2.5 py-2 rounded-2xl bg-zinc-200 font-mono text-[10px] truncate mr-2">
                    {`[![My 2026 GitMyth](https://gitmyth.netlify.app/api/og?user=${hero.username})](https://gitmyth.netlify.app/?u=${hero.username})`}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        `[![My 2026 GitMyth](https://gitmyth.netlify.app/api/og?user=${hero.username})](https://gitmyth.netlify.app/?u=${hero.username})`
                      )
                      setCopiedReadme(true)
                      setTimeout(() => setCopiedReadme(false), 2000)
                    }}
                    className="px-3 py-2 rounded-2xl bg-[#09090b] text-[#00FF00] font-mono text-[10px] font-bold uppercase cursor-pointer shrink-0"
                  >
                    {copiedReadme ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Arrow */}
      {slide !== SLIDE_COUNT - 1 && (
        <button
          type="button"
          onClick={nextSlide}
          disabled={slide === SLIDE_COUNT - 1}
          aria-label="Next Slide"
          className="hidden sm:flex w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-25 text-white items-center justify-center ml-5 cursor-pointer shrink-0"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}
    </div>
  )
}
