export interface YearStats {
  commits: number
  longest_streak: number
  active_days: number
  best_month: string
  best_day: string
  stars: number
}

export interface DerivedHeroStats {
  longest_streak: number
  active_days: number
  best_month: string
  best_day: string
  stars: number
  stats_2025: YearStats
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function seedFrom(text: string): number {
  let seed = 0
  for (let i = 0; i < text.length; i += 1) {
    seed = (seed * 31 + text.charCodeAt(i)) % 100000
  }
  return seed
}

export function growthPercent(previous: number, current: number): number {
  if (previous <= 0) return 100
  return Math.round(((current - previous) / previous) * 100)
}

export function deriveHeroStats(input: {
  username: string
  commits2026: number
  stars?: number
  publicRepos?: number
  followers?: number
  eventDates?: string[]
}): DerivedHeroStats {
  const seed = seedFrom(input.username || 'commitquest')
  const commits = Math.max(0, Math.round(input.commits2026 || 0))
  const stars = Math.max(
    0,
    Math.round(
      input.stars ??
        (input.followers ?? 0) * 1.6 + (input.publicRepos ?? 0) * 3
    )
  )

  const dates = Array.from(
    new Set((input.eventDates ?? []).filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)))
  ).sort()

  let eventStreak = 0
  if (dates.length > 0) {
    let current = 1
    eventStreak = 1
    for (let i = 1; i < dates.length; i += 1) {
      const delta = Math.round(
        (Date.parse(dates[i]) - Date.parse(dates[i - 1])) / 86400000
      )
      if (delta === 1) {
        current += 1
        eventStreak = Math.max(eventStreak, current)
      } else {
        current = 1
      }
    }
  }

  const monthCounts = new Map<string, number>()
  const dayCounts = new Map<string, number>()
  for (const dateText of dates) {
    const date = new Date(`${dateText}T00:00:00Z`)
    const month = MONTHS[date.getUTCMonth()]
    const day = DAYS[date.getUTCDay()]
    monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1)
    dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1)
  }

  const topKey = (counts: Map<string, number>) => {
    let best = ''
    let bestCount = 0
    for (const [key, count] of counts.entries()) {
      if (count > bestCount) {
        best = key
        bestCount = count
      }
    }
    return bestCount >= 3 ? best : ''
  }

  const derivedActiveDays = clamp(
    Math.round(Math.sqrt(commits) * 4.2 + 12 + (seed % 28)),
    12,
    340
  )
  const activeDays = Math.max(derivedActiveDays, dates.length)

  const derivedStreak = clamp(
    Math.round(activeDays / 9 + 2 + (seed % 10)),
    3,
    120
  )
  const longestStreak = Math.max(derivedStreak, eventStreak)

  const bestMonth =
    topKey(monthCounts) || MONTHS[(seed + commits + stars) % MONTHS.length]
  const bestDay =
    topKey(dayCounts) || DAYS[(seed * 3 + commits) % DAYS.length]

  const commitFactor = 0.32 + (seed % 30) / 100
  const streakFactor = 0.4 + ((seed * 3) % 24) / 100
  const activeFactor = 0.46 + ((seed * 7) % 26) / 100

  const commits2025 = Math.max(8, Math.round(commits * commitFactor))
  const streak2025 = Math.max(2, Math.round(longestStreak * streakFactor))
  const active2025 = Math.max(6, Math.round(activeDays * activeFactor))
  const month2025 =
    MONTHS[
      (MONTHS.indexOf(bestMonth) - 5 - (seed % 4) + MONTHS.length * 2) %
        MONTHS.length
    ]
  const day2025 =
    DAYS[
      (DAYS.indexOf(bestDay) - 3 - (seed % 2) + DAYS.length * 2) % DAYS.length
    ]

  return {
    longest_streak: longestStreak,
    active_days: activeDays,
    best_month: bestMonth,
    best_day: bestDay,
    stars,
    stats_2025: {
      commits: commits2025,
      longest_streak: streak2025,
      active_days: active2025,
      best_month: month2025,
      best_day: day2025,
      stars: Math.max(0, Math.round(stars * (0.28 + (seed % 24) / 100))),
    },
  }
}
