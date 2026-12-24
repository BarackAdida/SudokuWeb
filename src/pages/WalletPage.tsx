import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../components/dashboard/StatCard';
import {
  fetchWalletBalance,
  fetchWalletEntitlements,
  fetchWalletHistory,
} from '../api/wallet';
import type {
  Entitlement,
  LedgerEntry,
  WalletEntitlementsResponse,
} from '../types/wallet';

const PAGE_SIZE = 100;

const REASON_LABELS: Record<string, string> = {
  purchase: 'Purchase',
  bonus: 'Bonus',
  killer_game: 'Killer game',
  cosmetic_purchase: 'Cosmetic purchase',
  ticket_purchase: 'Ticket purchase',
  gift_sent: 'Gift sent',
  gift_received: 'Gift received',
  refund: 'Refund',
  admin_adjustment: 'Admin adjustment',
  daily_ranking_reward: 'Daily ranking reward',
  exchange_to_pips: 'Exchange to Pips',
  exchange_from_sudocoins: 'Exchange from Sudocoins',
};

const ENTITLEMENT_KIND_LABELS: Record<string, string> = {
  killer_unlock: 'Killer Sudoku unlock (legacy)',
  theme: 'Theme',
  font_bundle: 'Font bundle',
  subscription: 'Pro subscription',
};

const ENTITLEMENT_SOURCE_LABELS: Record<string, string> = {
  iap: 'In-app purchase',
  purchase: 'Coin purchase',
  grant: 'Grant',
  subscription: 'Subscription',
};

function reasonLabel(reason: string): string {
  return (
    REASON_LABELS[reason] ??
    reason.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function kindLabel(kind: string): string {
  return (
    ENTITLEMENT_KIND_LABELS[kind] ??
    kind.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function sourceLabel(source: string): string {
  return (
    ENTITLEMENT_SOURCE_LABELS[source] ??
    source.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatChartLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function formatSigned(amount: number): string {
  if (amount === 0) return '0';
  const abs = Math.abs(amount).toLocaleString();
  return `${amount > 0 ? '+' : '-'}${abs}`;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number | string; color?: string }>;
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="dashboard-tooltip">
      <div className="dashboard-tooltip-label">{label}</div>
      {payload.map((p) => (
        <div key={String(p.name)} className="dashboard-tooltip-row">
          <span style={{ color: p.color }}>{p.name}:</span>{' '}
          <strong>
            {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
          </strong>
        </div>
      ))}
    </div>
  );
}

type DirectionFilter = 'all' | 'credit' | 'debit';

export default function WalletPage() {
  const [balance, setBalance] = useState<number | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);
  const [nextOffset, setNextOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [showExpired, setShowExpired] = useState(false);

  const [reasonFilter, setReasonFilter] = useState('all');
  const [dirFilter, setDirFilter] = useState<DirectionFilter>('all');
  const [refSearch, setRefSearch] = useState('');

  useEffect(() => {
    let cancelled = false;

    const emptyEntitlements: WalletEntitlementsResponse = {
      count: 0,
      supported_subscription_product_ids: [],
      entitlements: [],
    };

    Promise.all([
      fetchWalletBalance(),
      fetchWalletHistory({ limit: PAGE_SIZE, offset: 0 }),
      fetchWalletEntitlements(true).catch(() => emptyEntitlements),
    ])
      .then(([bal, hist, ents]) => {
        if (cancelled) return;
        setBalance(bal.balance);
        setEntries(hist.entries);
        setNextOffset(hist.entries.length);
        setHasMore(hist.entries.length === hist.limit);
        setEntitlements(ents.entitlements);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Failed to load wallet';
        setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const handleRefresh = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    fetchWalletHistory({ limit: PAGE_SIZE, offset: nextOffset })
      .then((hist) => {
        setEntries((prev) => {
          const seen = new Set(prev.map((e) => e.id));
          return [...prev, ...hist.entries.filter((e) => !seen.has(e.id))];
        });
        setNextOffset((o) => o + hist.entries.length);
        setHasMore(hist.entries.length === hist.limit);
        setBalance(hist.balance);
        setError(null);
      })
      .catch((err: unknown) => {
        const message =
          err instanceof Error ? err.message : 'Could not load more entries';
        setError(message);
      })
      .finally(() => setLoadingMore(false));
  };

  const creditsTotal = useMemo(
    () => entries.reduce((sum, e) => (e.amount > 0 ? sum + e.amount : sum), 0),
    [entries],
  );

  const debitsTotal = useMemo(
    () =>
      entries.reduce(
        (sum, e) => (e.amount < 0 ? sum + Math.abs(e.amount) : sum),
        0,
      ),
    [entries],
  );

  const netFlow = creditsTotal - debitsTotal;

  const activeEntitlements = useMemo(
    () => entitlements.filter((e) => e.is_active),
    [entitlements],
  );
  const expiredEntitlements = useMemo(
    () => entitlements.filter((e) => !e.is_active),
    [entitlements],
  );

  const activeSubscription = useMemo(
    () =>
      activeEntitlements.find((e) => e.kind === 'subscription') ?? null,
    [activeEntitlements],
  );

  const chronologicalEntries = useMemo(() => {
    return [...entries].sort((a, b) => {
      const ta = new Date(a.created_at).getTime();
      const tb = new Date(b.created_at).getTime();
      return ta - tb || a.id - b.id;
    });
  }, [entries]);

  const balanceSeries = useMemo(
    () =>
      chronologicalEntries.map((e) => ({
        label: formatChartLabel(e.created_at),
        balance: e.balance_after,
        ts: e.created_at,
      })),
    [chronologicalEntries],
  );

  const reasonOptions = useMemo(() => {
    const set = new Set(entries.map((e) => e.reason));
    return Array.from(set).sort((a, b) => reasonLabel(a).localeCompare(reasonLabel(b)));
  }, [entries]);

  const reasonBreakdown = useMemo(() => {
    const map = new Map<string, { credits: number; debits: number }>();
    for (const e of entries) {
      const key = e.reason || 'unknown';
      if (!map.has(key)) map.set(key, { credits: 0, debits: 0 });
      const bucket = map.get(key)!;
      if (e.amount >= 0) bucket.credits += e.amount;
      else bucket.debits += Math.abs(e.amount);
    }
    return Array.from(map.entries())
      .map(([reason, v]) => ({
        reason: reasonLabel(reason),
        credits: v.credits,
        debits: v.debits,
      }))
      .filter((r) => r.credits > 0 || r.debits > 0)
      .sort((a, b) => b.credits + b.debits - (a.credits + a.debits));
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = refSearch.trim().toLowerCase();
    return entries.filter((e) => {
      if (reasonFilter !== 'all' && e.reason !== reasonFilter) return false;
      if (dirFilter === 'credit' && e.amount <= 0) return false;
      if (dirFilter === 'debit' && e.amount >= 0) return false;
      if (q) {
        const hay = `${e.reference_id} ${reasonLabel(e.reason)} ${e.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, reasonFilter, dirFilter, refSearch]);

  if (loading && balance === null && entries.length === 0) {
    return <div className="dashboard-loading">Loading wallet…</div>;
  }

  if (error && balance === null && entries.length === 0) {
    return <div className="dashboard-error">{error}</div>;
  }

  const heroStyle = {
    '--wallet-pro': activeSubscription ? '#16a34a' : '#18181b',
  } as CSSProperties;

  const reasonChartHeight = Math.max(220, reasonBreakdown.length * 46);

  return (
    <div className="dashboard-page">
      <div className="dashboard-toolbar">
        <h1 className="dashboard-page-title">Wallet</h1>
        <span className="dashboard-muted">
          {entries.length.toLocaleString()} ledger entr
          {entries.length === 1 ? 'y' : 'ies'} loaded
          {hasMore ? ' · more available' : ''}
        </span>
      </div>

      {error ? (
        <div className="social-toast social-toast--error" style={{ marginBottom: '-0.5rem' }}>
          ⚠ {error}
        </div>
      ) : null}

      {/* Balance hero */}
      <div className="wallet-hero" style={heroStyle}>
        <div className="wallet-hero-main">
          <div className="wallet-coin-mark" aria-hidden="true">
            <span>₵</span>
          </div>
          <div>
            <span className="wallet-hero-eyebrow">Sudocoin balance</span>
            <h2 className="wallet-balance-value">
              {balance !== null ? balance.toLocaleString() : '—'}
            </h2>
            <p className="dashboard-muted">
              Used for tickets, gifts, cosmetics and game entries.
            </p>
          </div>
        </div>

        <div className="wallet-hero-side">
          {activeSubscription ? (
            <span className="wallet-hero-chip is-pro">
              Pro active
              {activeSubscription.expires_at
                ? ` · until ${formatDate(activeSubscription.expires_at)}`
                : ''}
            </span>
          ) : null}
          <span className="wallet-hero-chip">
            {activeEntitlements.length} active entitlement
            {activeEntitlements.length === 1 ? '' : 's'}
          </span>
          <span className="wallet-hero-chip">
            {entries.length.toLocaleString()} entries loaded
          </span>
          <button
            type="button"
            className="dash-btn-sm"
            onClick={handleRefresh}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* KPI row */}
      <div className="dashboard-kpi-grid">
        <StatCard
          label="Current Balance"
          value={balance !== null ? balance.toLocaleString() : '—'}
          hint="Live Sudocoin balance"
          accent="info"
        />
        <StatCard
          label="Credits"
          value={creditsTotal.toLocaleString()}
          hint={`From ${entries.length} loaded entries`}
          accent="success"
        />
        <StatCard
          label="Debits"
          value={debitsTotal.toLocaleString()}
          hint={`From ${entries.length} loaded entries`}
          accent="warn"
        />
        <StatCard
          label="Net Flow"
          value={formatSigned(netFlow)}
          hint="Credits − debits (loaded)"
          accent={netFlow >= 0 ? 'success' : 'warn'}
        />
      </div>

      {/* Entitlements */}
      <div className="dashboard-chart-card">
        <div className="dashboard-toolbar">
          <h2>Entitlements</h2>
          <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            {expiredEntitlements.length > 0 ? (
              <button
                type="button"
                className="dash-btn-xs"
                onClick={() => setShowExpired((v) => !v)}
              >
                {showExpired ? 'Hide' : 'Show'} expired (
                {expiredEntitlements.length})
              </button>
            ) : null}
            <span className="dashboard-muted">
              {activeEntitlements.length} active
            </span>
          </div>
        </div>

        {activeEntitlements.length === 0 && expiredEntitlements.length === 0 ? (
          <div className="dashboard-muted">
            No entitlements yet. Purchases and Pro subscriptions will appear
            here.
          </div>
        ) : (
          <>
            {activeEntitlements.length > 0 ? (
              <div className="wallet-ent-grid">
                {activeEntitlements.map((e) => (
                  <div key={e.id} className="wallet-ent-card is-active">
                    <div className="wallet-ent-top">
                      <span className="wallet-ent-kind">
                        {kindLabel(e.kind)}
                      </span>
                      <span className="wallet-ent-status is-active">
                        Active
                      </span>
                    </div>
                    {e.reference ? (
                      <div className="wallet-ent-ref">{e.reference}</div>
                    ) : null}
                    <div className="wallet-ent-meta">
                      <span>Source: {sourceLabel(e.source)}</span>
                      <span>Granted: {formatDate(e.granted_at)}</span>
                      <span>
                        {e.expires_at
                          ? `Expires: ${formatDate(e.expires_at)}`
                          : 'No expiry'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="dashboard-muted">
                No active entitlements right now.
              </div>
            )}

            {showExpired && expiredEntitlements.length > 0 ? (
              <>
                <h2 style={{ marginTop: '1.25rem' }}>Expired</h2>
                <div className="wallet-ent-grid">
                  {expiredEntitlements.map((e) => (
                    <div key={e.id} className="wallet-ent-card is-expired">
                      <div className="wallet-ent-top">
                        <span className="wallet-ent-kind">
                          {kindLabel(e.kind)}
                        </span>
                        <span className="wallet-ent-status">Expired</span>
                      </div>
                      {e.reference ? (
                        <div className="wallet-ent-ref">{e.reference}</div>
                      ) : null}
                      <div className="wallet-ent-meta">
                        <span>Source: {sourceLabel(e.source)}</span>
                        <span>Granted: {formatDate(e.granted_at)}</span>
                        <span>Expired: {formatDate(e.expires_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </>
        )}
      </div>

      {/* Charts */}
      <div className="dashboard-mode-grid">
        <div className="dashboard-chart-card">
          <h2>Balance Trajectory</h2>
          {balanceSeries.length === 0 ? (
            <div className="dashboard-muted">No ledger entries yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart
                data={balanceSeries}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="walletBalanceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#18181b" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#18181b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="label"
                  stroke="var(--text-3)"
                  fontSize={10}
                  minTickGap={40}
                />
                <YAxis stroke="var(--text-3)" fontSize={12} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="balance"
                  name="Balance"
                  stroke="#18181b"
                  strokeWidth={2}
                  fill="url(#walletBalanceFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
          <p className="dashboard-muted" style={{ marginTop: '.5rem', fontSize: '.78rem' }}>
            Based on {entries.length} loaded entries (newest ledger page(s)).
          </p>
        </div>

        <div className="dashboard-chart-card">
          <h2>Activity by Reason</h2>
          {reasonBreakdown.length === 0 ? (
            <div className="dashboard-muted">No activity yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height={reasonChartHeight}>
              <BarChart
                data={reasonBreakdown}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  stroke="var(--text-3)"
                  fontSize={11}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="reason"
                  width={150}
                  stroke="var(--text-3)"
                  fontSize={11}
                />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="credits"
                  name="Credits"
                  fill="#16a34a"
                  radius={[0, 4, 4, 0]}
                />
                <Bar
                  dataKey="debits"
                  name="Debits"
                  fill="#dc2626"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Ledger */}
      <div className="dashboard-chart-card">
        <div className="dashboard-toolbar">
          <h2>Ledger</h2>
          <span className="dashboard-muted">
            {filteredEntries.length.toLocaleString()} of{' '}
            {entries.length.toLocaleString()} loaded entries shown
          </span>
        </div>

        <div className="wallet-ledger-filters">
          <label className="wallet-filter">
            <span>Reason</span>
            <select
              className="dashboard-select"
              value={reasonFilter}
              onChange={(e) => setReasonFilter(e.target.value)}
            >
              <option value="all">All reasons</option>
              {reasonOptions.map((r) => (
                <option key={r} value={r}>
                  {reasonLabel(r)}
                </option>
              ))}
            </select>
          </label>

          <div className="wallet-filter">
            <span>Direction</span>
            <div className="dashboard-pill-group">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'credit', label: 'Credits' },
                  { key: 'debit', label: 'Debits' },
                ] as { key: DirectionFilter; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`dashboard-pill${
                    dirFilter === opt.key ? ' is-active' : ''
                  }`}
                  onClick={() => setDirFilter(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="wallet-filter wallet-filter--search">
            <span>Search reference</span>
            <input
              type="search"
              className="wallet-search-input"
              placeholder="reference id or reason…"
              value={refSearch}
              onChange={(e) => setRefSearch(e.target.value)}
            />
          </label>
        </div>

        <p className="dashboard-muted" style={{ marginTop: '.5rem', fontSize: '.76rem' }}>
          Filters apply to the {entries.length} entries currently loaded. Use
          Load more to pull older ledger pages.
        </p>

        {filteredEntries.length === 0 ? (
          <div className="dashboard-muted" style={{ marginTop: '.85rem' }}>
            {entries.length === 0
              ? 'No transactions yet. Your ledger will appear here after your first reward or purchase.'
              : 'No ledger entries match the current filters.'}
          </div>
        ) : (
          <div className="dashboard-table-wrap" style={{ marginTop: '.85rem' }}>
            <table className="dashboard-table wallet-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Reason</th>
                  <th>Reference</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th style={{ textAlign: 'right' }}>Balance after</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((e) => (
                  <tr key={e.id}>
                    <td>{formatDateTime(e.created_at)}</td>
                    <td>
                      <span className="wallet-reason-chip">
                        {reasonLabel(e.reason)}
                      </span>
                    </td>
                    <td>{e.reference_id || '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span
                        className={`wallet-ledger-amount ${
                          e.amount >= 0 ? 'is-credit' : 'is-debit'
                        }`}
                      >
                        {formatSigned(e.amount)}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {e.balance_after.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {hasMore ? (
          <div className="wallet-load-more">
            <button
              type="button"
              className="dash-btn-sm"
              onClick={handleLoadMore}
              disabled={loadingMore}
            >
              {loadingMore
                ? 'Loading more…'
                : `Load more (${PAGE_SIZE} older entries)`}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}