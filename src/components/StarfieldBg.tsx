import { useEffect, useRef } from 'react'

interface Star {
  x: number
  y: number
  radius: number
  color: string
  phase: number
  speed: number
}

const STAR_COLORS = ['#FFFFFF', '#F0F4FF', '#FFF6E8']

export function StarfieldBg() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let stars: Star[] = []
    let width = 0
    let height = 0
    let frame = 0
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const buildStars = () => {
      stars = Array.from({ length: 180 }, (_, index) => ({
        x: Math.random(),
        y: Math.random(),
        radius: index % 7 === 0 ? 2 : 0.7 + Math.random() * 0.9,
        color: STAR_COLORS[index % STAR_COLORS.length],
        phase: Math.random() * Math.PI * 2,
        speed: 4 + Math.random() * 5,
      }))
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const centerFactor = (x: number, y: number) => {
      const dx = (x - width / 2) / (width * 0.36)
      const dy = (y - height * 0.38) / (height * 0.28)
      const distance = Math.sqrt(dx * dx + dy * dy)
      if (distance <= 0.75) return 0.28
      if (distance >= 1.15) return 1
      return 0.28 + ((distance - 0.75) / 0.4) * 0.72
    }

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height)
      for (const star of stars) {
        const twinkle = reduceMotion.matches
          ? 0.5
          : 0.25 +
            0.6 *
              (0.5 +
                0.5 *
                  Math.sin(
                    (time / 1000) * ((Math.PI * 2) / star.speed) + star.phase
                  ))
        const alpha = twinkle * centerFactor(star.x * width, star.y * height)
        if (alpha <= 0.01) continue
        ctx.globalAlpha = alpha
        ctx.fillStyle = star.color
        ctx.beginPath()
        ctx.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const loop = (time: number) => {
      draw(time)
      frame = window.requestAnimationFrame(loop)
    }

    buildStars()
    resize()
    draw(0)
    if (!reduceMotion.matches) frame = window.requestAnimationFrame(loop)

    const onResize = () => {
      resize()
      draw(performance.now())
    }
    const onMotionChange = () => {
      window.cancelAnimationFrame(frame)
      if (reduceMotion.matches) {
        draw(0)
      } else {
        frame = window.requestAnimationFrame(loop)
      }
    }

    window.addEventListener('resize', onResize)
    reduceMotion.addEventListener('change', onMotionChange)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
      reduceMotion.removeEventListener('change', onMotionChange)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  )
}
