import { apiFetch } from './client';
import type {
  ClassicDailyResponse,
  ClassicDistributionResponse,
  ClassicStatsSummary,
  KillerDailyResponse,
  KillerStatsSummary,
  ModeStats,
  PersonalBestsResponse,
  RankSummary,
  RankingsResponse,
  RecentScoresResponse,
  PersonalBestGhostResponse,
  StreakStatus,
  StreakActivityRangeResponse,
  StreakRecoverResponse,
} from '../types/stats';

export const API_PATHS = {
  stats: {
    classic: '/me/',
    scores: '/scores/me/',
    summary: '/classic/stats/summary/',
    daily: '/classic/stats/daily/',
    distribution: '/classic/stats/distribution/',
    rankings: '/rankings/',
    dailyRankings: '/rankings/daily/',
    personalBests: '/personal-bests/',
    personalBestGhost: '/personal-best/ghost/',
    streak: '/streak/status/',
    streakRecover: '/streak/recover/',
    streakActivity: '/streak/activity/',
  },
   killer: {
    stats: '/killer/stats/',
    rankings: '/killer/rankings/',
    summary: '/killer/stats/summary/',
    daily: '/killer/stats/daily/',
    distribution: '/killer/stats/distribution/',
  },
  achievements: {
    me: '/achievements/me/',
    rank: '/achievements/rank/',
    ranks: '/achievements/ranks/',
    unseen: '/achievements/me/unseen/',
  },
  social: {
    me: '/social/me/',
    friends: '/social/friends/',
    mail: '/social/mail/',
  },
  wallet: {
    balance: '/wallet/balance/',
    history: '/wallet/history/',
  },
} as const;

export function fetchClassicStats(): Promise<ModeStats> {
  return apiFetch<ModeStats>(API_PATHS.stats.classic);
}

export function fetchKillerStats(): Promise<ModeStats> {
  return apiFetch<ModeStats>(API_PATHS.killer.stats);
}

export function fetchStreakStatus(): Promise<StreakStatus> {
  return apiFetch<StreakStatus>(API_PATHS.stats.streak);
}

export function fetchUserRank(): Promise<RankSummary> {
  return apiFetch<RankSummary>(API_PATHS.achievements.rank);
}

export function fetchAchievementsMe(): Promise<unknown> {
  return apiFetch<unknown>(API_PATHS.achievements.me);
}

export function fetchPersonalBests(): Promise<PersonalBestsResponse> {
  return apiFetch<PersonalBestsResponse>(API_PATHS.stats.personalBests);
}

export function fetchWalletBalance(): Promise<unknown> {
  return apiFetch<unknown>(API_PATHS.wallet.balance);
}

export function fetchSocialFriends(): Promise<unknown> {
  return apiFetch<unknown>(API_PATHS.social.friends);
}

export function fetchClassicSummary(): Promise<ClassicStatsSummary> {
  return apiFetch<ClassicStatsSummary>(API_PATHS.stats.summary);
}

export function fetchClassicDaily(days = 90): Promise<ClassicDailyResponse> {
  return apiFetch<ClassicDailyResponse>(`${API_PATHS.stats.daily}?days=${days}`);
}

export function fetchKillerSummary(): Promise<KillerStatsSummary> {
  return apiFetch<KillerStatsSummary>(API_PATHS.killer.summary);
}

export function fetchKillerDaily(days = 90): Promise<KillerDailyResponse> {
  return apiFetch<KillerDailyResponse>(`${API_PATHS.killer.daily}?days=${days}`);
}

export function fetchStreakActivity(
  days = 365,
): Promise<StreakActivityRangeResponse> {
  return apiFetch<StreakActivityRangeResponse>(
    `${API_PATHS.stats.streakActivity}?days=${days}`,
  );
}

export function recoverStreak(): Promise<StreakRecoverResponse> {
  return apiFetch<StreakRecoverResponse>(API_PATHS.stats.streakRecover, {
    method: 'POST',
  });
}

export function fetchKillerDistribution(
  difficulty = 'all',
): Promise<ClassicDistributionResponse> {
  return apiFetch<ClassicDistributionResponse>(
    `${API_PATHS.killer.distribution}?difficulty=${difficulty}`,
  );
}

export function fetchPersonalBestGhost(
  mode: 'classic' | 'killer',
  difficulty: 'easy' | 'medium' | 'hard' | 'expert',
): Promise<PersonalBestGhostResponse> {
  return apiFetch<PersonalBestGhostResponse>(
    `${API_PATHS.stats.personalBestGhost}${mode}/${difficulty}/`,
  );
}

export function fetchClassicDistribution(
  difficulty = 'all',
): Promise<ClassicDistributionResponse> {
  return apiFetch<ClassicDistributionResponse>(
    `${API_PATHS.stats.distribution}?difficulty=${difficulty}`,
  );
}

export function fetchRecentScores(): Promise<RecentScoresResponse> {
  return apiFetch<RecentScoresResponse>(API_PATHS.stats.scores);
}

export type RankingsQuery = {
  scope?: 'global' | 'country';
  country?: string;
  difficulty?: 'all' | 'easy' | 'medium' | 'hard' | 'expert';
  sort?: 'total_score' | 'best_score' | 'games';
  limit?: number;
};

function toQuery(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const s = search.toString();
  return s ? `?${s}` : '';
}

export function fetchRankings(q: RankingsQuery = {}): Promise<RankingsResponse> {
  return apiFetch<RankingsResponse>(
    `${API_PATHS.stats.rankings}${toQuery({ ...q })}`,
  );
}

export function fetchDailyRankings(
  q: RankingsQuery & { period?: 'today' | 'all_time' } = {},
): Promise<RankingsResponse> {
  return apiFetch<RankingsResponse>(
    `${API_PATHS.stats.dailyRankings}${toQuery({ ...q })}`,
  );
}

export function fetchKillerRankings(
  q: RankingsQuery = {},
): Promise<RankingsResponse> {
  return apiFetch<RankingsResponse>(
    `${API_PATHS.killer.rankings}${toQuery({ ...q })}`,
  );
}