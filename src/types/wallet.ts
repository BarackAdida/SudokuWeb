export interface WalletBalanceResponse {
  balance: number;
}

export interface LedgerEntry {
  id: number;
  amount: number;
  reason: string;
  reference_id: string;
  balance_after: number;
  created_at: string;
}

export interface WalletHistoryResponse {
  balance: number;
  limit: number;
  offset: number;
  count: number;
  entries: LedgerEntry[];
}

export interface Entitlement {
  id: number;
  kind: string;
  reference: string;
  source: string;
  granted_at: string;
  expires_at: string | null;
  is_active: boolean;
}

export interface WalletEntitlementsResponse {
  count: number;
  supported_subscription_product_ids: string[];
  entitlements: Entitlement[];
}