import { useEffect, useRef, useState } from 'react'

export function isRateLimitMessage(message: string | null): boolean {
  return Boolean(
    message &&
      /rate.?limit|too many requests|\b429\b|breather|burst limit|legends forging/i.test(
        message
      )
  )
}

export function RateLimitWhy() {
  const [pinned, setPinned] = useState(false)
  const [hovered, setHovered] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const open = pinned || hovered

  useEffect(() => {
    if (!pinned) return
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setPinned(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [pinned])

  return (
    <span ref={ref} className="inline-block">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setPinned((value) => !value)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="ml-2 inline-flex cursor-pointer items-center font-semibold text-amber-300 underline decoration-dotted underline-offset-4 hover:text-white focus:outline-none"
      >
        why?
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-50 mb-3 box-border block w-[min(90vw,360px)] -translate-x-1/2 whitespace-normal break-words rounded-xl border border-zinc-700/80 bg-[#0D0D12] p-4 text-left text-xs font-normal leading-relaxed text-zinc-200 shadow-2xl"
        >
          <strong className="text-white">
            Intentional Live-Data Guardrail:
          </strong>{' '}
          GitMyth fetches real-time public GitHub telemetry with zero OAuth
          login required and never fabricates fake stats. Because public
          GitHub requests share an hourly burst cap, brand-new handles
          temporarily pause during traffic spikes
          <span className="text-white"> — </span>
          while any already-forged legend in the Hall of Fame loads instantly.
        </span>
      )}
    </span>
  )
}
