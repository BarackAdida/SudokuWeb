
export type AchievementTier =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond';

export interface AchievementItem {
  slug: string;
  name: string;
  description: string;
  tier: AchievementTier;
  category: string;
  points: number;
  reward_coins: number;
  reward_badge: string;
  reward_title: string;
  is_hidden: boolean;
  target: number;
  sort_order: number;
  series: string;
  series_order: number;
  unlocked: boolean;
  unlocked_at: string | null;
  progress: number | null;
}

export interface SeriesMeta {
  slug: string;
  name: string;
  description: string;
}

export interface AchievementDetail extends AchievementItem {
  series_meta: SeriesMeta;
  series_achievements: AchievementItem[];
}

export interface UserAchievementItem {
  achievement: AchievementItem;
  unlocked_at: string;
  context: Record<string, unknown>;
  is_seen: boolean;
}

export interface UnseenAchievement {
  slug: string;
  name: string;
  description: string;
  tier: AchievementTier;
  points: number;
  reward_coins: number;
  reward_badge: string;
  reward_title: string;
  unlocked_at: string;
  context: Record<string, unknown>;
}

export interface UnseenCountResponse {
  unseen: number;
  total_unlocked: number;
}

export interface NextRankInfo {
  tier: number;
  name: string;
  numeral: string;
  full_name: string;
  points_required: number;
  remaining: number;
}

export interface RankPayload {
  tier: number;
  name: string;
  numeral: string;
  full_name: string;
  slug: string;
  description: string;
  icon: string;
  color: string;
  accent: string;
  points: number;
  total_points: number;
  points_for_current_stage: number;
  points_for_next_stage: number | null;
  progress_pct: number;
  to_next: number;
  next_rank: NextRankInfo | null;
  stage_index: number;
  total_stages: number;
}

export interface RankStage {
  index: number;
  tier: number;
  numeral: string;
  name: string;
  full_name: string;
  slug: string;
  description: string;
  icon: string;
  color: string;
  accent: string;
  points_required: number;
}

export interface RanksLadderResponse {
  total_points: number;
  total_stages: number;
  growth_rate: number;
  target_ratio: number;
  stages: RankStage[];
  current: RankPayload | null;
}