export interface DifficultyBreakdown {
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  played: number;
  finished: number;
  total_score: number;
  best_score: number;
  average_score: number;
}

export interface ModeStats {
  username: string;
  country: string | null;
  total_played: number;
  total_finished: number;
  total_score: number;
  best_score: number;
  average_score: number;
  by_level: DifficultyBreakdown[];
  is_pro: boolean;
}

export interface StreakActivityItem {
  date: string;
  source: string;
}

export interface StreakStatus {
  calendar_month: string;
  current_streak: number;
  longest_streak: number;
  last_played_date: string | null;
  activity_dates?: Array<StreakActivityItem | string>;
  played_today: boolean;
  streak_freezes: number;
  recovery_tickets: number;
  can_recover: boolean;
  recoverable_date: string | null;
  lost_streak?: number;
  lost_on_date?: string | null;
  [key: string]: unknown;
}

export interface StreakActivityRangeResponse {
  days: number;
  start_date: string;
  end_date: string;
  activity: StreakActivityItem[];
}

export interface StreakRecoverResponse {
  success: boolean;
  current_streak: number;
  longest_streak: number;
  recovery_tickets: number;
  streak_freezes: number;
  message: string;
}

export interface RankSummary {
  tier?: string | number;
  label?: string;
  name?: string;
  color?: string;
  [key: string]: unknown;
}

export interface RankingEntry {
  rank: number;
  user_id: number | null;
  username: string;
  country: string | null;
  total_score: number;
  games_finished: number;
  best_score: number;
  is_pro: boolean;
  is_bot: boolean;
  avatar_preset: string;
  avatar_source: string;
  avatar_url: string | null;
  rank_summary?: RankSummary | null;
}

export interface RankingsResponse {
  scope: string;
  country: string | null;
  difficulty: string;
  sort: string;
  rankings: RankingEntry[];
  daily?: boolean;
  period?: string;
  date?: string | null;
  metric?: string;
  me?: RankingEntry | null;
}

export interface ClassicStatsSummary {
  total_score: number;
  best_score: number;
  average_score: number;
  games_scored: number;
  games_played: number;
  games_finished: number;
  completion_rate: number;
  total_time_seconds: number;
  average_time_seconds: number;
  average_mistakes: number;
  average_hints: number;
  daily: {
    games: number;
    total_score: number;
    best_score: number;
  };
  free_play: {
    games: number;
    total_score: number;
    best_score: number;
  };
}

export interface ClassicDailyBucket {
  date: string;
  games: number;
  total_score: number;
  best_score: number;
  average_score: number;
  total_elapsed_seconds: number;
  average_elapsed_seconds: number;
  mistakes: number;
  hints_used: number;
  daily_games: number;
}

export interface ClassicDailyResponse {
  days: number;
  start_date: string;
  end_date: string;
  buckets: ClassicDailyBucket[];
}

export interface DistributionBucket {
  min: number;
  max: number;
  count: number;
}

export interface ClassicDistributionResponse {
  difficulty: string;
  bucket_size: number;
  total_games: number;
  buckets: DistributionBucket[];
}

export interface RecentScore {
  id: number;
  user: number;
  session: number | null;
  game_id: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  score: number;
  base_points: number;
  mistakes: number;
  hints_used: number;
  elapsed_seconds: number;
  created_at: string;
  breakdown: Record<string, unknown> | null;
  is_daily?: boolean;
}

export interface RecentScoresResponse {
  total_score: number;
  best_score: number;
  games_played: number;
  recent: RecentScore[];
}

export interface PersonalBestMove {
  row: number;
  col: number;
  value: number;
  timestamp_ms: number;
}

export interface PersonalBestEntry {
  mode: 'classic' | 'killer' | string;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert' | string;
  elapsed_ms: number;
  elapsed_seconds?: number;
  moves: PersonalBestMove[];
  updated_at: string | null;
}

export interface PersonalBestsResponse {
  personal_bests: Record<string, PersonalBestEntry | null>;
}

export interface PersonalBestGhostResponse {
  ghost_available: boolean;
  mode?: string;
  difficulty?: string;
  elapsed_ms?: number;
  moves?: PersonalBestMove[];
}

export interface KillerDailyLimit {
  is_unlimited: boolean;
  free_limit: number;
  started_today: number;
  free_remaining: number | null;
}

export interface KillerRecentGame {
  id: number;
  game_id: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  score: number;
  base_points: number;
  mistakes: number;
  hints_used: number;
  elapsed_seconds: number;
  cages_completed: number;
  perfect_cages: number;
  created_at: string;
}

export interface KillerStatsSummary {
  total_score: number;
  best_score: number;
  average_score: number;
  games_scored: number;
  games_played: number;
  games_finished: number;
  completion_rate: number;
  total_time_seconds: number;
  average_time_seconds: number;
  average_mistakes: number;
  average_hints: number;
  total_cages_completed: number;
  total_perfect_cages: number;
  perfect_cage_rate: number;
  daily_limit: KillerDailyLimit;
  recent_games: KillerRecentGame[];
}

export interface KillerDailyBucket {
  date: string;
  games: number;
  total_score: number;
  best_score: number;
  average_score: number;
  total_elapsed_seconds: number;
  average_elapsed_seconds: number;
  mistakes: number;
  hints_used: number;
  cages_completed: number;
  perfect_cages: number;
}

export interface KillerDailyResponse {
  days: number;
  start_date: string;
  end_date: string;
  buckets: KillerDailyBucket[];
}