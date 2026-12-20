export interface AuthUser {
  token: string;
  user_id: number;
  player_id: string;
  username: string;
  has_pro?: boolean;
  has_killer_access?: boolean;
}

export interface AuthResponse {
  message: string;
  token: string;
  user_id: number;
  player_id: string;
  username: string;
  guest_claim?: unknown;
  has_pro?: boolean;
  has_killer_access?: boolean;
}