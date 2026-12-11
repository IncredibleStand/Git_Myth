import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sword,
  VolumeX,
  X,
} from 'lucide-react'
import type { Hero } from '../types'
import { soundtrack, type TrackMode } from '../utils/soundtrack'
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

export function StoryDeckModal({
  hero,
  onClose,
  onBattleHero,
}: StoryDeckModalProps) {
  const [slide, setSlide] = useState(0)
  const [slideElapsedMs, setSlideElapsedMs] = useState(0)
  const [paused, setPaused] = useState(false)
  const [track, setTrack] = useState<TrackMode>('lofi')
  const [copied, setCopied] = useState(false)
  const [copiedReadme, setCopiedReadme] = useState(false)
  const [cardStyle, setCardStyle] = useState<CardStyle>('BENTO')
  const [themeIndex, setThemeIndex] = useState(0)
  const [drawer, setDrawer] = useState<'none' | 'save' | 'share'>('none')
  const [aspect, setAspect] = useState<CardAspect>('story')

  const activeTheme = CARD_THEMES[themeIndex]
  const STYLES: CardStyle[] = ['BENTO', 'POSTER', 'HEADLINE']

  const previewDataUrl = useMemo(() => {
    if (drawer !== 'save') return ''
    return renderHeroCardCanvas(hero, {
      style: cardStyle,
      theme: activeTheme,
      aspect,
    }).toDataURL('image/png')
  }, [drawer, hero, cardStyle, activeTheme, aspect])

  useEffect(() => {
    soundtrack.start('lofi')
    return () => {
      soundtrack.stop()
    }
  }, [])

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
    soundtrack.start(next)
  }

  const nextSlide = useCallback(() => {
    setSlideElapsedMs(0)
    setSlide((s) => (s < SLIDE_COUNT - 1 ? s + 1 : s))
  }, [])

  const prevSlide = useCallback(() => {
    setSlideElapsedMs(0)
    setSlide((s) => (s > 0 ? s - 1 : 0))
  }, [])

  useEffect(() => {
    if (paused || drawer !== 'none' || slide >= SLIDE_COUNT - 1) return
    const interval = window.setInterval(() => {
      setSlideElapsedMs((prev) => {
        const next = prev + 50
        if (next >= SLIDE_DURATION_MS) {
          setSlide((s) => (s < SLIDE_COUNT - 1 ? s + 1 : s))
          return 0
        }
        return next
      })
    }, 50)
    return () => window.clearInterval(interval)
  }, [slide, paused, drawer])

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
    const url = `${window.location.origin}/hero/${hero.username}`
    await navigator.clipboard.writeText(url)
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
    <div className="fixed inset-0 z-50 bg-[#09090b]/95 flex items-center justify-center p-3 sm:p-6">
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close Story Deck"
        className="fixed top-4 right-4 z-50 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Left Arrow */}
      <button
        type="button"
        onClick={prevSlide}
        disabled={slide === 0}
        aria-label="Previous Slide"
        className="hidden sm:flex w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-25 text-white items-center justify-center mr-5 cursor-pointer shrink-0"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>

      {/* Mobile-Aspect Story Card */}
      <div className="max-w-[440px] w-full h-[min(88vh,860px)] rounded-[40px] overflow-hidden relative shadow-2xl select-none">
        {/* Top Story Chrome */}
        <div className="absolute top-0 left-0 right-0 z-30 p-4">
          {/* 8 Segmented Progress Bars */}
          <div className="flex items-center mb-3">
            {Array.from({ length: SLIDE_COUNT }).map((_, idx) => (
              <div
                key={idx}
                className={`flex-1 h-1 rounded-full bg-black/25 overflow-hidden ${
                  idx < SLIDE_COUNT - 1 ? 'mr-1' : ''
                }`}
              >
                <div
                  className={`h-full bg-white ${
                    idx < slide
                      ? 'w-full'
                      : idx === slide && !paused && slide < SLIDE_COUNT - 1
                        ? 'w-full transition-all ease-linear'
                        : idx === slide
                          ? 'w-full'
                          : 'w-0'
                  }`}
                  style={
                    idx === slide && !paused && slide < SLIDE_COUNT - 1
                      ? { transitionDuration: `${SLIDE_DURATION_MS}ms` }
                      : undefined
                  }
                />
              </div>
            ))}
          </div>

          {/* Header Row */}
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/75 text-white">
              COMMITQUEST &apos;26 • {String(slide + 1).padStart(2, '0')}/08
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
                      className={`w-[2px] bg-white rounded-full mr-[2px] ${
                        isPlayingAudio ? 'eq-bar-1' : 'h-1.5'
                      }`}
                    />
                    <span
                      className={`w-[2px] bg-white rounded-full mr-[2px] ${
                        isPlayingAudio ? 'eq-bar-2' : 'h-2.5'
                      }`}
                    />
                    <span
                      className={`w-[2px] bg-white rounded-full ${
                        isPlayingAudio ? 'eq-bar-3' : 'h-1.5'
                      }`}
                    />
                  </span>
                )}
                {trackLabel}
              </button>
            </div>
          </div>
        </div>

        {/* Full-Height Left / Right Tap Zones */}
        <button
          type="button"
          aria-label="Previous Slide"
          onClick={prevSlide}
          className="absolute inset-y-16 left-0 w-1/2 z-20 cursor-pointer bg-transparent"
        />
        <button
          type="button"
          aria-label="Next Slide"
          onClick={nextSlide}
          className="absolute inset-y-16 right-0 w-1/2 z-20 cursor-pointer bg-transparent"
        />

        {/* SLIDE 1: Acid Lime */}
        {slide === 0 && (
          <div
            key={`${hero.username}-0`}
            className="w-full h-full bg-[#ccff33] text-[#09090b] p-7 pt-20 flex flex-col justify-between relative"
          >
            <div className="anim-stagger-1 font-mono text-xs font-bold uppercase tracking-widest">
              @{hero.username} • 2026 EDITION
            </div>
            <div>
              <div className="anim-stagger-2 font-display text-[6.5rem] sm:text-[8rem] font-extrabold leading-[0.88] tracking-tighter -ml-1">
                20
              </div>
              <div className="anim-stagger-2 font-display text-[6.5rem] sm:text-[8rem] font-extrabold leading-[0.88] tracking-tighter text-right -mr-1 mb-6">
                26
              </div>
              <h2 className="anim-stagger-3 font-display text-2xl font-extrabold leading-tight">
                Ready to rewind your 2026?
              </h2>
            </div>
            <div className="anim-stagger-4 inline-block self-start px-3.5 py-1.5 rounded-full bg-[#09090b] text-white font-mono text-[11px] font-bold uppercase">
              Your Year in Code
            </div>
          </div>
        )}

        {/* SLIDE 2: Electric Green */}
        {slide === 1 && (
          <div
            key={`${hero.username}-1`}
            className="w-full h-full bg-[#38e54d] text-[#09090b] p-7 pt-20 flex flex-col justify-between relative overflow-hidden"
          >
            <div className="mt-4">
              <div className="anim-stagger-1 inline-block p-1.5 bg-white rounded-3xl shadow-lg -rotate-3 mb-6">
                <img
                  src={hero.avatar_url}
                  alt={hero.username}
                  className="w-24 h-24 rounded-2xl object-cover"
                />
              </div>
              <h2 className="anim-stagger-2 font-display text-[clamp(1.25rem,5.5vw,2rem)] font-extrabold tracking-tight leading-tight mb-3 break-words">
                Hey, @{hero.username}
              </h2>
              <p className="anim-stagger-3 text-lg font-bold leading-snug">
                You shipped {hero.commits_2026} commits across {hero.public_repos}{' '}
                repos in 2026.
              </p>
            </div>
            <div className="anim-stagger-4 self-end px-4 py-2.5 rounded-2xl bg-[#2b35ff] text-white font-mono text-xs font-bold uppercase">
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
            <div className="anim-stagger-1 font-mono text-xs font-bold uppercase tracking-widest text-[#ccff33]">
              2026 SHIPPING OUTPUT
            </div>
            <div>
              <div className="anim-stagger-2 font-display text-[6.5rem] sm:text-[8rem] font-extrabold text-[#ccff33] tracking-tighter leading-[0.88] mb-3">
                {hero.commits_2026}
              </div>
              <div className="anim-stagger-3 font-display text-2xl font-extrabold mb-6">
                commits shipped.
              </div>
              <div className="anim-stagger-4 inline-block px-3.5 py-1.5 rounded-full bg-[#09090b] text-[#ccff33] font-mono text-xs font-bold uppercase">
                TOP WEAPON: {hero.top_language}
              </div>
            </div>
            <div className="anim-stagger-4 flex items-center">
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  className={`flex-1 h-4 rounded-md bg-[#ccff33] ${
                    i < 9 ? 'mr-1' : ''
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
            className="w-full h-full bg-[#ff3898] text-[#09090b] p-7 pt-20 flex flex-col justify-between relative overflow-hidden"
          >
            <div className="pointer-events-none absolute -right-10 top-24 -rotate-12 text-5xl font-black uppercase opacity-10 whitespace-nowrap">
              commit git commit
            </div>
            <div className="anim-stagger-1 font-mono text-xs font-bold uppercase tracking-widest">
              YOUR 2026 RPG CLASS
            </div>
            <div>
              <h2 className="anim-stagger-2 font-display text-[clamp(1.55rem,6.5vw,2.6rem)] font-extrabold uppercase leading-[1.08] mb-3 break-normal">
                {hero.hero_class}
              </h2>
              <p className="anim-stagger-3 text-lg font-bold italic">
                &ldquo;{hero.hero_title}&rdquo;
              </p>
            </div>
            <div className="anim-stagger-4 self-start px-3.5 py-1.5 rounded-full bg-[#ff6319] text-[#09090b] font-mono text-xs font-bold uppercase">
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
              <div className="anim-stagger-1 font-mono text-xs font-bold uppercase tracking-widest mb-2">
                COMBAT ATTRIBUTES
              </div>
              <div className="anim-stagger-2 font-display text-[5.5rem] sm:text-[7rem] font-extrabold leading-[0.88] tracking-tighter">
                LVL {hero.level}
              </div>
              <div className="anim-stagger-3 font-mono text-xs font-bold mt-2">
                {hero.xp.toLocaleString()} XP
              </div>
            </div>

            <div className="anim-stagger-3 space-y-3">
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

            <div className="anim-stagger-4 p-3.5 rounded-2xl bg-white font-mono text-xs font-bold">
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
            <div className="anim-stagger-1 font-mono text-xs font-bold uppercase tracking-widest">
              2026 HERO&apos;S SAGA
            </div>
            <div
              className="anim-stagger-2 font-display text-4xl font-extrabold uppercase leading-[0.95] select-none"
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
            <div className="anim-stagger-3 p-4 rounded-2xl bg-white shadow-md">
              <p className="text-sm font-semibold leading-relaxed">
                {hero.saga}
              </p>
            </div>
            <div className="anim-stagger-4 font-mono text-[11px] font-bold uppercase">
              Chapter 2026 Complete
            </div>
          </div>
        )}

        {/* SLIDE 7: Crimson Coral */}
        {slide === 6 && (
          <div
            key={`${hero.username}-6`}
            className="w-full h-full bg-[#ff4d4d] text-white p-7 pt-20 flex flex-col justify-between"
          >
            <div className="anim-stagger-1 font-mono text-xs font-bold uppercase tracking-widest text-[#09090b]">
              THE DUNGEON MASTER&apos;S ROAST
            </div>
            <div className="anim-stagger-2 p-5 rounded-2xl bg-[#09090b] text-white">
              <p className="text-base font-bold leading-relaxed">{hero.roast}</p>
            </div>
            <div className="anim-stagger-3 space-y-2.5">
              <div className="p-4 rounded-2xl bg-white text-[#09090b] font-mono text-xs font-bold">
                2027 QUEST PROPHECY: {hero.quest_2027}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  void acceptQuest()
                }}
                disabled={questAccepted || acceptingQuest}
                className={`relative z-30 w-full py-2.5 rounded-full font-mono text-xs font-bold uppercase cursor-pointer ${
                  questAccepted
                    ? 'bg-[#ccff33] text-[#09090b]'
                    : 'bg-[#09090b] text-white hover:bg-zinc-900'
                }`}
              >
                {questAccepted
                  ? '2027 Quest Accepted ✓'
                  : acceptingQuest
                    ? 'Pledging...'
                    : 'Accept 2027 Quest ⚔️'}
              </button>
            </div>
          </div>
        )}

        {/* SLIDE 8: Multi-Style Collectible Final Card */}
        {slide === 7 && (
          <div
            key={`${hero.username}-7`}
            className="w-full h-full bg-[#09090b] text-white p-5 pt-16 flex flex-col justify-between overflow-y-auto relative z-30"
          >
            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={prevSlide}
                className="font-mono text-[10px] font-bold uppercase text-zinc-400 hover:text-white cursor-pointer"
              >
                ← BACK
              </button>
              <span className="font-mono text-[10px] text-zinc-500">
                SWIPE FOR STYLES
              </span>
            </div>

            {/* Card Style Preview */}
            <div
              className="anim-stagger-1"
              onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchStartX === null) return
                const dx = e.changedTouches[0].clientX - touchStartX
                if (Math.abs(dx) > 40) {
                  const idx = STYLES.indexOf(cardStyle)
                  const nextIdx =
                    dx < 0
                      ? (idx + 1) % STYLES.length
                      : (idx - 1 + STYLES.length) % STYLES.length
                  setCardStyle(STYLES[nextIdx])
                }
                setTouchStartX(null)
              }}
            >
              {cardStyle === 'BENTO' && (
                <div className="border border-zinc-800 bg-[#141418] rounded-3xl p-4">
                  <div className="flex items-center mb-3">
                    <img
                      src={hero.avatar_url}
                      alt={hero.username}
                      className="w-11 h-11 rounded-2xl border border-zinc-700 mr-3 object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-base font-black leading-tight">
                        My 2026
                      </div>
                      <div className="flex flex-wrap items-center mt-0.5">
                        <span className="font-mono text-[11px] text-zinc-400 mr-2">
                          @{hero.username}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white text-[#09090b] font-mono text-[10px] font-bold">
                          LVL {hero.level}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 mb-2">
                    <div
                      className="rounded-2xl p-3 mr-1"
                      style={{
                        backgroundColor: activeTheme.accent,
                        color: activeTheme.accentText,
                      }}
                    >
                      <div className="font-mono text-[9px] font-bold uppercase">
                        COMMITS
                      </div>
                      <div className="text-2xl font-black leading-tight mt-0.5">
                        {hero.commits_2026}
                      </div>
                    </div>
                    <div className="bg-[#ff3898] text-[#09090b] rounded-2xl p-3 ml-1">
                      <div className="font-mono text-[9px] font-bold uppercase">
                        CLASS
                      </div>
                      <div className="text-sm font-black leading-snug mt-0.5 break-words">
                        {hero.hero_class}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 mb-2">
                    <div className="bg-[#cbb2fe] text-[#09090b] rounded-2xl p-2 mr-1">
                      <div className="font-mono text-[9px] font-bold uppercase">
                        ATK
                      </div>
                      <div className="text-base font-black">{hero.attack}</div>
                    </div>
                    <div className="bg-[#ff6319] text-[#09090b] rounded-2xl p-2 mx-0.5">
                      <div className="font-mono text-[9px] font-bold uppercase">
                        DEF
                      </div>
                      <div className="text-base font-black">{hero.defense}</div>
                    </div>
                    <div className="bg-[#2b35ff] text-white rounded-2xl p-2 ml-1">
                      <div className="font-mono text-[9px] font-bold uppercase">
                        SPD
                      </div>
                      <div className="text-base font-black">{hero.speed}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between px-3 py-1.5 rounded-full border border-zinc-700 bg-zinc-900 font-mono text-[10px] mb-2">
                    <span className="text-zinc-400 truncate mr-2">
                      {hero.signature_weapon}
                    </span>
                    <strong style={{ color: activeTheme.accent }}>
                      {hero.xp.toLocaleString()} XP
                    </strong>
                  </div>

                  <div className="flex items-center justify-between font-mono text-[9px] text-zinc-500">
                    <span>commit-quest.netlify.app</span>
                    <span className="text-zinc-300 font-bold">
                      POWERED BY NETLIFY
                    </span>
                  </div>
                </div>
              )}

              {cardStyle === 'POSTER' && (
                <div
                  className="rounded-3xl p-4"
                  style={{
                    backgroundColor: activeTheme.accent,
                    color: activeTheme.accentText,
                  }}
                >
                  <div className="flex items-center mb-4">
                    <img
                      src={hero.avatar_url}
                      alt={hero.username}
                      className="w-11 h-11 rounded-2xl border-2 border-[#09090b] mr-3 object-cover"
                    />
                    <div>
                      <div className="text-base font-black leading-tight">
                        My 2026
                      </div>
                      <div className="font-mono text-[11px] font-bold opacity-80">
                        @{hero.username} • LVL {hero.level}
                      </div>
                    </div>
                  </div>

                  <div className="border-t-2 border-[#09090b] py-2 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase">
                      COMMITS
                    </span>
                    <span className="text-2xl font-black">
                      {hero.commits_2026}
                    </span>
                  </div>
                  <div className="border-t-2 border-[#09090b] py-2 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase mr-2">
                      CLASS
                    </span>
                    <span className="text-sm font-black text-right break-words">
                      {hero.hero_class}
                    </span>
                  </div>
                  <div className="border-t-2 border-b-2 border-[#09090b] py-2 flex items-center justify-between mb-3">
                    <span className="font-mono text-[10px] font-bold uppercase">
                      POWER
                    </span>
                    <span className="text-lg font-black">
                      {hero.xp.toLocaleString()} XP
                    </span>
                  </div>

                  <div className="flex items-center justify-between font-mono text-[9px] font-bold">
                    <span>commit-quest.netlify.app</span>
                    <span>POWERED BY NETLIFY</span>
                  </div>
                </div>
              )}

              {cardStyle === 'HEADLINE' && (
                <div className="border border-zinc-800 bg-[#141418] rounded-3xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[11px] text-zinc-400">
                      @{hero.username}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500">
                      2026
                    </span>
                  </div>
                  <div className="text-xs font-bold text-zinc-300">
                    This year I shipped
                  </div>
                  <div
                    className="text-5xl font-black tracking-tight leading-none my-1"
                    style={{ color: activeTheme.accent }}
                  >
                    {hero.commits_2026}
                  </div>
                  <div className="text-sm font-bold mb-3">commits.</div>

                  <div className="grid grid-cols-2 mb-3">
                    <div
                      className="rounded-2xl p-2.5 mr-1 mb-1.5"
                      style={{
                        backgroundColor: activeTheme.accent,
                        color: activeTheme.accentText,
                      }}
                    >
                      <div className="font-mono text-[9px] font-bold uppercase">
                        CLASS
                      </div>
                      <div className="text-xs font-black leading-snug break-words">
                        {hero.hero_class}
                      </div>
                    </div>
                    <div
                      className="rounded-2xl p-2.5 ml-1 mb-1.5 border"
                      style={{ borderColor: activeTheme.accent }}
                    >
                      <div className="font-mono text-[9px] font-bold uppercase text-zinc-400">
                        WEAPON
                      </div>
                      <div className="text-xs font-bold truncate">
                        {hero.signature_weapon}
                      </div>
                    </div>
                    <div
                      className="rounded-2xl p-2.5 mr-1 border"
                      style={{ borderColor: activeTheme.accent }}
                    >
                      <div className="font-mono text-[9px] font-bold uppercase text-zinc-400">
                        POWER
                      </div>
                      <div className="text-xs font-bold">LVL {hero.level}</div>
                    </div>
                    <div
                      className="rounded-2xl p-2.5 ml-1"
                      style={{
                        backgroundColor: activeTheme.accent,
                        color: activeTheme.accentText,
                      }}
                    >
                      <div className="font-mono text-[9px] font-bold uppercase">
                        XP
                      </div>
                      <div className="text-xs font-black">
                        {hero.xp.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between font-mono text-[9px] text-zinc-500">
                    <span>commit-quest.netlify.app</span>
                    <span className="text-zinc-300 font-bold">
                      POWERED BY NETLIFY
                    </span>
                  </div>
                </div>
              )}

              {/* Style Switcher Dots & Label */}
              <div className="flex items-center justify-center mt-2.5">
                {STYLES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setCardStyle(st)}
                    className={`h-1.5 rounded-full transition-all mr-1.5 last:mr-0 cursor-pointer ${
                      cardStyle === st
                        ? 'w-5 bg-white'
                        : 'w-1.5 bg-zinc-600 hover:bg-zinc-400'
                    }`}
                    aria-label={st}
                  />
                ))}
              </div>
              <div className="text-center font-mono text-[10px] text-zinc-400 mt-1">
                {cardStyle}
              </div>

              {/* 5 Theme Swatches */}
              <div className="flex items-center justify-center mt-2">
                {CARD_THEMES.map((t, idx) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setThemeIndex(idx)}
                    aria-label={t.name}
                    className={`w-6 h-6 rounded-full mr-2 last:mr-0 cursor-pointer transition-transform ${
                      themeIndex === idx
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#09090b] scale-110'
                        : ''
                    }`}
                    style={{ backgroundColor: t.accent }}
                  />
                ))}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="anim-stagger-2 mt-2">
              <div className="grid grid-cols-2 mb-2">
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

              <div className="flex items-center justify-between font-mono text-[10px] text-zinc-400 px-1">
                <button
                  type="button"
                  onClick={() => setSlide(0)}
                  className="hover:text-white cursor-pointer"
                >
                  ↻ REPLAY
                </button>
                <button
                  type="button"
                  onClick={() => onBattleHero(hero.username)}
                  className="hover:text-[#ccff33] font-bold cursor-pointer flex items-center"
                >
                  <Sword className="w-3 h-3 mr-1" />
                  VS A FRIEND →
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
                      className={`p-2 rounded-2xl border text-center cursor-pointer ${
                        i < 2 ? 'mr-1.5' : ''
                      } ${
                        aspect === opt.id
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
                  onClick={() => {
                    const canvas = renderHeroCardCanvas(hero, {
                      style: cardStyle,
                      theme: activeTheme,
                      aspect,
                    })
                    const link = document.createElement('a')
                    link.download = `commit-quest-2026-${hero.username}-${aspect}.png`
                    link.href = canvas.toDataURL('image/png')
                    link.click()
                  }}
                  className="w-full py-2.5 rounded-full bg-[#09090b] text-[#ccff33] font-mono text-xs font-bold uppercase mb-2 cursor-pointer"
                >
                  Download {aspect} image
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const canvas = renderHeroCardCanvas(hero, {
                      style: cardStyle,
                      theme: activeTheme,
                      aspect,
                    })
                    canvas.toBlob(async (blob) => {
                      if (!blob) return
                      const file = new File(
                        [blob],
                        `commit-quest-${hero.username}.png`,
                        { type: 'image/png' }
                      )
                      if (
                        navigator.share &&
                        navigator.canShare?.({ files: [file] })
                      ) {
                        await navigator.share({
                          title: `My 2026 CommitQuest — @${hero.username}`,
                          files: [file],
                        })
                      } else {
                        const link = document.createElement('a')
                        link.download = `commit-quest-2026-${hero.username}-${aspect}.png`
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
                        `My 2026 CommitQuest: ${hero.hero_class} (${hero.commits_2026} commits)!`
                      )}&url=${encodeURIComponent(
                        `https://commit-quest.netlify.app/hero/${hero.username}`
                      )}`,
                    },
                    {
                      name: 'LinkedIn',
                      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                        `https://commit-quest.netlify.app/hero/${hero.username}`
                      )}`,
                    },
                    {
                      name: 'WhatsApp',
                      url: `https://wa.me/?text=${encodeURIComponent(
                        `My 2026 CommitQuest: https://commit-quest.netlify.app/hero/${hero.username}`
                      )}`,
                    },
                    {
                      name: 'Reddit',
                      url: `https://www.reddit.com/submit?url=${encodeURIComponent(
                        `https://commit-quest.netlify.app/hero/${hero.username}`
                      )}&title=${encodeURIComponent(
                        `My 2026 CommitQuest — ${hero.hero_class}`
                      )}`,
                    },
                    {
                      name: 'Threads',
                      url: `https://threads.net/intent/post?text=${encodeURIComponent(
                        `My 2026 CommitQuest: https://commit-quest.netlify.app/hero/${hero.username}`
                      )}`,
                    },
                    {
                      name: 'Bluesky',
                      url: `https://bsky.app/intent/compose?text=${encodeURIComponent(
                        `My 2026 CommitQuest: ${hero.hero_class} (${hero.commits_2026} commits) https://commit-quest.netlify.app/hero/${hero.username}`
                      )}`,
                    },
                  ].map((s, i) => (
                    <a
                      key={s.name}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`py-1.5 rounded-full border border-[#09090b] bg-white hover:bg-[#09090b] hover:text-white text-center font-mono text-[11px] font-bold mb-1.5 ${
                        i % 3 !== 2 ? 'mr-1.5' : ''
                      }`}
                    >
                      {s.name}
                    </a>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void copyShareLink()}
                  className="w-full py-2.5 rounded-full bg-[#09090b] text-[#ccff33] font-mono text-xs font-bold uppercase mb-3 cursor-pointer"
                >
                  {copied ? 'Copied!' : 'Copy link'}
                </button>

                <div className="font-mono text-[10px] font-bold uppercase text-zinc-500 mb-1.5">
                  EMBED ON GITHUB
                </div>
                <div className="flex items-center">
                  <div className="flex-1 px-2.5 py-2 rounded-2xl bg-zinc-200 font-mono text-[10px] truncate mr-2">
                    {`[![My 2026 CommitQuest](https://commit-quest.netlify.app/api/og?user=${hero.username})](https://commit-quest.netlify.app/hero/${hero.username})`}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        `[![My 2026 CommitQuest](https://commit-quest.netlify.app/api/og?user=${hero.username})](https://commit-quest.netlify.app/hero/${hero.username})`
                      )
                      setCopiedReadme(true)
                      setTimeout(() => setCopiedReadme(false), 2000)
                    }}
                    className="px-3 py-2 rounded-2xl bg-[#09090b] text-[#ccff33] font-mono text-[10px] font-bold uppercase cursor-pointer shrink-0"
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
      <button
        type="button"
        onClick={nextSlide}
        disabled={slide === SLIDE_COUNT - 1}
        aria-label="Next Slide"
        className="hidden sm:flex w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-25 text-white items-center justify-center ml-5 cursor-pointer shrink-0"
      >
        <ChevronRight className="w-6 h-6" />
      </button>
    </div>
  )
}
