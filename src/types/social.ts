import type { RankPayload } from './achievements';

export interface SocialRankSummary {
  tier: number;
  name: string;
  icon: string;
  color: string;
  accent: string;
}

export interface PublicProfile {
  username: string;
  country: string | null;
  total_score: number;
  best_score: number;
  games_finished: number;
  avatar_preset: string;
  avatar_source: string;
  avatar_url: string | null;
  is_friend: boolean;
  follows_you: boolean;
  is_mutual: boolean;
  request_pending: boolean;
  request_incoming: boolean;
  rank: SocialRankSummary | null;
  achievement_rank: SocialRankSummary | null;
  longest_streak: number;
}

export interface UsernameChangeStatus {
  can_change: boolean;
  tickets_owned: number;
  requires_premium: boolean;
  is_premium: boolean;
  changes_used: number;
  last_changed_at: string | null;
  next_available_at: string | null;
  cooldown_days: number;
}

export interface SocialMe {
  player_id: string;
  username: string;
  country: string | null;
  is_premium: boolean;
  friend_count: number;
  friend_limit: number | null;
  at_friend_limit: boolean;
  pending_requests: number;
  unread_mail: number;
  avatar_preset: string;
  avatar_source: string;
  avatar_url: string | null;
  avatar_change: Record<string, unknown>;
  username_change: UsernameChangeStatus;
  rank: RankPayload;
}

export interface SearchPlayersResponse {
  query: string;
  found: boolean;
  count: number;
  exact_match: boolean;
  results: PublicProfile[];
}

export interface FriendsListResponse {
  count: number;
  limit: number | null;
  at_friend_limit: boolean;
  is_premium: boolean;
  friends: PublicProfile[];
}

export interface FriendRequestItem {
  id: number;
  message: string;
  created_at: string;
  player: PublicProfile;
}

export interface FriendRequestsResponse {
  incoming_count: number;
  outgoing_count: number;
  incoming: FriendRequestItem[];
  outgoing: FriendRequestItem[];
}

export interface AddFriendResponse {
  requested: boolean;
  pending: boolean;
  request_id: number;
  friend_count: number;
  friend_limit: number | null;
  player: PublicProfile;
}

export interface AcceptFriendResponse {
  accepted: boolean;
  request_id: number;
  player: PublicProfile;
  friend_count: number;
}

export interface RemoveFriendResponse {
  removed: boolean;
  friend_count: number;
  reason?: string;
}

export interface MailMessageItem {
  id: number;
  category: string;
  subject: string;
  body: string;
  created_at: string;
  read_at: string | null;
  is_read: boolean;
  deleted_at: string | null;
  sender?: number | string | null;
  sender_username?: string | null;
  sender_username_display?: string | null;
  friend_request?: number | null;
  reward_kind?: string | null;
  reward_amount?: number;
  reward_reference?: string;
  reward_payload?: Record<string, unknown>;
  claimed_at?: string | null;
  is_claimable?: boolean;
}

export interface MailListResponse {
  count: number;
  unread: number;
  limit: number;
  offset: number;
  messages: MailMessageItem[];
}

export interface MailDetailResponse {
  message: MailMessageItem;
  unread: number;
}

export interface ClaimMailResponse {
  claimed: boolean;
  already_claimed: boolean;
  amount: number;
  balance: number;
  unread: number;
}

export interface GiftCoinConfig {
  min: number;
  max: number;
  cost_per_coin: number;
  cooldown_hours: number;
}

export interface GiftTicketItem {
  type: string;
  label: string;
  owned: number;
  price: number;
}

export interface GiftCatalogResponse {
  balance: number;
  coins: GiftCoinConfig;
  tickets: GiftTicketItem[];
}

export interface SendCoinGiftResponse {
  sent: boolean;
  recipient: string;
  amount_received: number;
  amount_sent: number;
  new_balance: number;
}

export interface SendTicketGiftResponse {
  success: boolean;
  recipient: string;
  ticket_type: string;
  balance: number;
}

export interface ChangeUsernameResponse {
  changed: boolean;
  username: string;
  player_id: string;
  username_change: UsernameChangeStatus;
}