export interface YearStats {
  commits: number
  longest_streak: number
  active_days: number
  best_month: string
  best_day: string
  stars: number
}

export interface ContributionDay {
  date: string
  count: number
  level: number
}

export type ContributionWeek = ContributionDay[]

export interface Hero {
  username: string
  avatar_url: string
  name: string | null
  public_repos: number
  followers: number
  commits_2026: number
  top_language: string
  hero_class: string
  hero_title: string
  level: number
  xp: number
  attack: number
  defense: number
  speed: number
  signature_weapon: string
  saga: string
  roast: string
  quest_2027: string
  models_used: string[]
  quest_accepted?: boolean
  longest_streak?: number
  active_days?: number
  best_month?: string
  best_day?: string
  stars?: number
  stats_2025?: YearStats
  contribution_weeks?: ContributionWeek[]
  daily_contributions?: ContributionDay[]
  updated_at?: string
}

export interface BattleRecord {
  id: number
  challenger: string
  opponent: string
  winner: string
  commentary: string
  created_at: string
  challenger_avatar?: string
  opponent_avatar?: string
}

export interface LeaderboardResponse {
  developers: Hero[]
  legends?: Hero[]
  totalCount?: number
  recent_battles: BattleRecord[]
  stats: {
    total_heroes: number
    total_battles: number
  }
}

export interface BattleResponse {
  battle: BattleRecord
  challenger: Hero
  opponent: Hero
  outcome: {
    winner: string
    rounds: number
    challenger_hp_left: number
    opponent_hp_left: number
  }
  commentary: string
}
