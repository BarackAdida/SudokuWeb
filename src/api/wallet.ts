import { apiFetch } from './client';
import type {
  WalletBalanceResponse,
  WalletEntitlementsResponse,
  WalletHistoryResponse,
} from '../types/wallet';

export function fetchWalletBalance(): Promise<WalletBalanceResponse> {
  return apiFetch<WalletBalanceResponse>('/wallet/balance/');
}

export function fetchWalletHistory(
  params: { limit?: number; offset?: number } = {},
): Promise<WalletHistoryResponse> {
  const q = new URLSearchParams();
  if (params.limit != null) q.set('limit', String(params.limit));
  if (params.offset != null) q.set('offset', String(params.offset));
  const qs = q.toString();
  return apiFetch<WalletHistoryResponse>(
    `/wallet/history/${qs ? `?${qs}` : ''}`,
  );
}

export function fetchWalletEntitlements(
  includeExpired = true,
): Promise<WalletEntitlementsResponse> {
  return apiFetch<WalletEntitlementsResponse>(
    `/wallet/entitlements/${includeExpired ? '?include_expired=1' : ''}`,
  );
}