import { apiFetch } from './client';
import type {
  AchievementDetail,
  AchievementItem,
  RankPayload,
  RanksLadderResponse,
  UnseenAchievement,
  UnseenCountResponse,
  UserAchievementItem,
} from '../types/achievements';

export function fetchAchievementsCatalog(): Promise<AchievementItem[]> {
  return apiFetch<AchievementItem[]>('/achievements/?include_hidden=1');
}

export function fetchAchievementDetail(
  slug: string,
): Promise<AchievementDetail> {
  return apiFetch<AchievementDetail>(
    `/achievements/${encodeURIComponent(slug)}/`,
  );
}

export function fetchMyAchievements(): Promise<UserAchievementItem[]> {
  return apiFetch<UserAchievementItem[]>('/achievements/me/');
}

export function fetchUnseenAchievements(): Promise<UnseenAchievement[]> {
  return apiFetch<UnseenAchievement[]>('/achievements/me/unseen/');
}

export function fetchUnseenCount(): Promise<UnseenCountResponse> {
  return apiFetch<UnseenCountResponse>('/achievements/me/unseen-count/');
}

export function markAchievementsSeen(
  slugs?: string[],
): Promise<{ marked: number }> {
  return apiFetch<{ marked: number }>('/achievements/me/mark-seen/', {
    method: 'POST',
    body: JSON.stringify(slugs && slugs.length > 0 ? { slugs } : {}),
  });
}

export function fetchMyRank(): Promise<RankPayload> {
  return apiFetch<RankPayload>('/achievements/rank/');
}

export function fetchRanksLadder(): Promise<RanksLadderResponse> {
  return apiFetch<RanksLadderResponse>('/achievements/ranks/');
}