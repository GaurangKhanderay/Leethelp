export interface UserStats {
  attempted: number
  solved: number
  hints: number
}

export interface DailyStats {
  day: string
  attempted: number
  solved: number
  hints: number
}

export interface RecentEvent {
  id: string
  createdAt: string
  eventType: 'attempt' | 'solve' | 'hint'
  problemSlug: string
  problemTitle?: string
  metadata?: Record<string, any>
}

export interface Problem {
  id: string
  slug: string
  title: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  url: string
  tags: string[]
}

export interface UserProfile {
  user_id: string
  display_name?: string
  photo_url?: string
  timezone: string
  preferences: Record<string, any>
}

export interface DashboardData {
  totals: UserStats
  daily: DailyStats[]
  recent: RecentEvent[]
  problems: Problem[]
}
