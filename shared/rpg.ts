export interface RpgInput {
  commits2026: number
  activeDays: number
  longestStreak: number
  stars: number
}

export interface RpgStats {
  xp: number
  level: number
  attack: number
  defense: number
  speed: number
}

function safe(value: number): number {
  return Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0
}

export function levelForXp(xp: number): number {
  const value = safe(xp)
  return Math.min(99, Math.max(1, Math.floor(Math.sqrt(value) / 6)))
}

export function computeRpgStats(input: RpgInput): RpgStats {
  const commits2026 = safe(input.commits2026)
  const activeDays = safe(input.activeDays)
  const longestStreak = safe(input.longestStreak)
  const stars = safe(input.stars)

  const xp = Math.max(
    100,
    Math.round(
      commits2026 * 10 +
        activeDays * 25 +
        longestStreak * 50 +
        stars * 5
    )
  )
  const level = levelForXp(xp)
  const attack = Math.min(
    99,
    Math.max(10, Math.round((commits2026 / 2500) * 99))
  )
  const defense = Math.min(
    99,
    Math.max(
      10,
      Math.round((activeDays / 365) * 60 + (longestStreak / 60) * 39)
    )
  )
  const avgCommitsPerActiveDay = commits2026 / Math.max(1, activeDays)
  const speed = Math.min(
    99,
    Math.max(10, Math.round((avgCommitsPerActiveDay / 12) * 99))
  )

  return { xp, level, attack, defense, speed }
}
