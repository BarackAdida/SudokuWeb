import { apiFetch } from './client';
import type {
  AcceptFriendResponse,
  AddFriendResponse,
  ChangeUsernameResponse,
  ClaimMailResponse,
  FriendRequestsResponse,
  FriendsListResponse,
  GiftCatalogResponse,
  MailDetailResponse,
  MailListResponse,
  RemoveFriendResponse,
  SearchPlayersResponse,
  SendCoinGiftResponse,
  SendTicketGiftResponse,
  SocialMe,
} from '../types/social';

const BASE = '/social';

export function fetchSocialMe(): Promise<SocialMe> {
  return apiFetch<SocialMe>(`${BASE}/me/`);
}

export function searchPlayers(q: string): Promise<SearchPlayersResponse> {
  const query = encodeURIComponent(q.trim());
  return apiFetch<SearchPlayersResponse>(`${BASE}/search/?q=${query}`);
}

export function fetchFriends(): Promise<FriendsListResponse> {
  return apiFetch<FriendsListResponse>(`${BASE}/friends/`);
}

export function addFriend(payload: {
  username?: string;
  player_id?: string;
  message?: string;
}): Promise<AddFriendResponse> {
  return apiFetch<AddFriendResponse>(`${BASE}/friends/add/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function removeFriend(payload: {
  username?: string;
  player_id?: string;
}): Promise<RemoveFriendResponse> {
  return apiFetch<RemoveFriendResponse>(`${BASE}/friends/remove/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchFriendRequests(): Promise<FriendRequestsResponse> {
  return apiFetch<FriendRequestsResponse>(`${BASE}/requests/`);
}

export function acceptFriendRequest(
  requestId: number,
): Promise<AcceptFriendResponse> {
  return apiFetch<AcceptFriendResponse>(`${BASE}/requests/accept/`, {
    method: 'POST',
    body: JSON.stringify({ request_id: requestId }),
  });
}

export function declineFriendRequest(
  requestId: number,
): Promise<{ declined: boolean; request_id: number }> {
  return apiFetch(`${BASE}/requests/decline/`, {
    method: 'POST',
    body: JSON.stringify({ request_id: requestId }),
  });
}

export function cancelFriendRequest(
  requestId: number,
): Promise<{ cancelled: boolean; request_id: number }> {
  return apiFetch(`${BASE}/requests/cancel/`, {
    method: 'POST',
    body: JSON.stringify({ request_id: requestId }),
  });
}

export function changeUsername(
  newUsername: string,
): Promise<ChangeUsernameResponse> {
  return apiFetch<ChangeUsernameResponse>(`${BASE}/username/change/`, {
    method: 'POST',
    body: JSON.stringify({ new_username: newUsername }),
  });
}

export function fetchMail(params?: {
  unread?: boolean;
  limit?: number;
  offset?: number;
  category?: string;
}): Promise<MailListResponse> {
  const q = new URLSearchParams();
  if (params?.unread) q.set('unread', '1');
  if (params?.limit) q.set('limit', String(params.limit));
  if (params?.offset) q.set('offset', String(params.offset));
  if (params?.category) q.set('category', params.category);
  const qs = q.toString();
  return apiFetch<MailListResponse>(`${BASE}/mail/${qs ? `?${qs}` : ''}`);
}

export function fetchMailMessage(pk: number): Promise<MailDetailResponse> {
  return apiFetch<MailDetailResponse>(`${BASE}/mail/${pk}/`);
}

export function markMailRead(
  pk?: number,
): Promise<{ updated: number; unread: number }> {
  const path = pk != null ? `${BASE}/mail/${pk}/read/` : `${BASE}/mail/read/`;
  return apiFetch(path, { method: 'POST' });
}

export function deleteMailMessage(
  pk: number,
): Promise<{ deleted: boolean; id: number; unread: number }> {
  return apiFetch(`${BASE}/mail/${pk}/delete/`, { method: 'DELETE' });
}

export function deleteMailBulk(payload: {
  ids?: number[];
  read_only?: boolean;
}): Promise<{ deleted: number; unread: number }> {
  return apiFetch(`${BASE}/mail/delete/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function claimMailReward(pk: number): Promise<ClaimMailResponse> {
  return apiFetch<ClaimMailResponse>(`${BASE}/mail/${pk}/claim/`, {
    method: 'POST',
  });
}

export function fetchGiftCatalog(): Promise<GiftCatalogResponse> {
  return apiFetch<GiftCatalogResponse>(`${BASE}/gift-catalog/`);
}

export function sendCoinGift(payload: {
  recipient: string;
  amount: number;
}): Promise<SendCoinGiftResponse> {
  return apiFetch<SendCoinGiftResponse>(`${BASE}/gift/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function sendTicketGift(payload: {
  recipient: string;
  ticket_type: string;
}): Promise<SendTicketGiftResponse> {
  return apiFetch<SendTicketGiftResponse>(`${BASE}/gift-ticket/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}