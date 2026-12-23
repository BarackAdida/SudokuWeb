import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties } from 'react';
import RankEmblem from '../components/dashboard/RankEmblem';
import {
  acceptFriendRequest,
  addFriend,
  cancelFriendRequest,
  changeUsername,
  claimMailReward,
  declineFriendRequest,
  deleteMailBulk,
  deleteMailMessage,
  fetchFriends,
  fetchFriendRequests,
  fetchGiftCatalog,
  fetchMail,
  fetchMailMessage,
  fetchSocialMe,
  markMailRead,
  removeFriend,
  searchPlayers,
  sendCoinGift,
  sendTicketGift,
} from '../api/social';
import type {
  FriendRequestItem,
  FriendsListResponse,
  FriendRequestsResponse,
  GiftCatalogResponse,
  MailListResponse,
  MailMessageItem,
  PublicProfile,
  SearchPlayersResponse,
  SocialMe,
} from '../types/social';

type Tab = 'friends' | 'requests' | 'search' | 'mail' | 'gifts';

const TABS: { key: Tab; label: string }[] = [
  { key: 'friends', label: 'Friends' },
  { key: 'requests', label: 'Requests' },
  { key: 'search', label: 'Search' },
  { key: 'mail', label: 'Mail' },
  { key: 'gifts', label: 'Gifts' },
];

const PRESET_GRADIENTS = [
  'linear-gradient(135deg, #18181b, #3f3f46)',
  'linear-gradient(135deg, #0284c7, #0369a1)',
  'linear-gradient(135deg, #16a34a, #15803d)',
  'linear-gradient(135deg, #d97706, #b45309)',
  'linear-gradient(135deg, #7c3aed, #5b21b6)',
];

function presetIndex(preset: string | null | undefined): number {
  if (!preset) return 0;
  const m = preset.match(/(\d+)$/);
  if (m) return (parseInt(m[1], 10) - 1) % PRESET_GRADIENTS.length;
  let hash = 0;
  for (let i = 0; i < preset.length; i += 1) {
    hash = (hash * 31 + preset.charCodeAt(i)) >>> 0;
  }
  return hash % PRESET_GRADIENTS.length;
}

function countryFlag(code: string | null | undefined): string {
  if (!code || code.length !== 2) return '🌐';
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return '🌐';
  return upper.replace(/./g, (c) =>
    String.fromCodePoint(127397 + c.charCodeAt(0)),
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
    hour: '2-digit',
    minute: '2-digit',
  });
}

function categoryLabel(cat: string): string {
  switch (cat) {
    case 'friend_request':
      return 'Friend request';
    case 'friend_accepted':
      return 'Friend accepted';
    case 'system':
      return 'System';
    default:
      return cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

function mailSenderLabel(m: MailMessageItem): string | null {
  if (m.sender_username_display) return m.sender_username_display;
  if (m.sender_username) return m.sender_username;
  if (typeof m.sender === 'string' && m.sender) return m.sender;
  return null;
}

function isMailClaimable(m: MailMessageItem): boolean {
  if (m.claimed_at) return false;
  if (typeof m.is_claimable === 'boolean') return m.is_claimable;
  return m.reward_kind === 'daily_ranking' && (m.reward_amount ?? 0) > 0;
}

interface AvatarProps {
  preset: string | null | undefined;
  source: string | null | undefined;
  url: string | null | undefined;
  username: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

function Avatar({ preset, source, url, username, size = 'sm' }: AvatarProps) {
  const initial = username ? username.charAt(0).toUpperCase() : '?';
  const cls = `rankings-avatar${
    size === 'lg' ? ' rankings-avatar--lg' : ''
  } social-avatar--${size}`;

  if (source === 'custom' && url) {
    return (
      <span className={cls}>
        <img src={url} alt={username} />
      </span>
    );
  }

  const bg = PRESET_GRADIENTS[presetIndex(preset)];
  return (
    <span className={cls} style={{ background: bg }}>
      {initial}
    </span>
  );
}

function relationBadge(p: PublicProfile): { label: string; cls: string } {
  if (p.is_mutual) return { label: 'Mutual', cls: 'is-mutual' };
  if (p.is_friend) return { label: 'Friends', cls: 'is-friends' };
  if (p.request_pending) return { label: 'Request sent', cls: 'is-pending' };
  if (p.request_incoming) return { label: 'Wants to be friends', cls: 'is-incoming' };
  if (p.follows_you) return { label: 'Follows you', cls: 'is-follows' };
  return { label: '', cls: '' };
}

function updateStoredUsername(newUsername: string) {
  try {
    const raw = localStorage.getItem('sudoku.auth.user');
    if (raw) {
      const parsed = JSON.parse(raw);
      parsed.username = newUsername;
      localStorage.setItem('sudoku.auth.user', JSON.stringify(parsed));
    }
    localStorage.setItem('username', newUsername);
  } catch {
    /* ignore */
  }
}

export default function SocialPage() {
  const [me, setMe] = useState<SocialMe | null>(null);
  const [friendsData, setFriendsData] = useState<FriendsListResponse | null>(null);
  const [requests, setRequests] = useState<FriendRequestsResponse | null>(null);
  const [mail, setMail] = useState<MailListResponse | null>(null);
  const [giftCatalog, setGiftCatalog] = useState<GiftCatalogResponse | null>(null);

  const [tab, setTab] = useState<Tab>('friends');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [copiedId, setCopiedId] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchState, setSearchState] = useState<{
    q: string;
    loading: boolean;
    result: SearchPlayersResponse | null;
    error: string | null;
  }>({ q: '', loading: false, result: null, error: null });

  // Mail detail
  const [openMail, setOpenMail] = useState<MailMessageItem | null>(null);

  // Gift state
  const [giftRecipient, setGiftRecipient] = useState<string>('');
  const [giftMode, setGiftMode] = useState<'coins' | 'ticket'>('coins');
  const [coinAmount, setCoinAmount] = useState<number>(10);
  const [ticketType, setTicketType] = useState<string>('');
  const [giftSending, setGiftSending] = useState(false);
  const [giftError, setGiftError] = useState<string | null>(null);
  const [giftSuccess, setGiftSuccess] = useState<string | null>(null);

  // Username change modal
  const [showUsernameModal, setShowUsernameModal] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [usernameSaving, setUsernameSaving] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [usernameSuccess, setUsernameSuccess] = useState<string | null>(null);

  const [reloadTick, setReloadTick] = useState(0);

  // Close modals on escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (openMail) setOpenMail(null);
      if (showUsernameModal) setShowUsernameModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openMail, showUsernameModal]);

  useEffect(() => {
    if (!openMail && !showUsernameModal) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [openMail, showUsernameModal]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchSocialMe(),
      fetchFriends(),
      fetchFriendRequests(),
      fetchMail({ limit: 50 }),
      fetchGiftCatalog(),
    ])
      .then(([meData, friendsRes, requestsRes, mailRes, catalogRes]) => {
        if (cancelled) return;
        setMe(meData);
        setFriendsData(friendsRes);
        setRequests(requestsRes);
        setMail(mailRes);
        setGiftCatalog(catalogRes);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Failed to load social data';
        setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  // Search effect — debounced, async only, no sync setState
  useEffect(() => {
    if (tab !== 'search') return;
    const q = searchQuery.trim();
    if (!q) return;

    let cancelled = false;
    const handle = window.setTimeout(() => {
      if (cancelled) return;
      setSearchState((prev) => ({ ...prev, loading: true, error: null }));
      searchPlayers(q)
        .then((res) => {
          if (cancelled) return;
          setSearchState({ q, loading: false, result: res, error: null });
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          const message =
            err instanceof Error ? err.message : 'Search failed';
          setSearchState({ q, loading: false, result: null, error: message });
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [searchQuery, tab]);

  const friends = friendsData?.friends ?? [];
  const friendCount = me?.friend_count ?? friendsData?.count ?? friends.length;
  const unreadCount = me?.unread_mail ?? mail?.unread ?? 0;
  const incomingCount = requests?.incoming_count ?? 0;
  const outgoingCount = requests?.outgoing_count ?? 0;

  const ticketOptions = giftCatalog?.tickets ?? [];

  const selectedTicket = useMemo(
    () => ticketOptions.find((t) => t.type === ticketType) ?? null,
    [ticketOptions, ticketType],
  );

  const refreshAll = () => setReloadTick((t) => t + 1);

  const flashSuccess = (msg: string) => {
    setActionMessage(msg);
    setActionError(null);
    window.setTimeout(() => setActionMessage((cur) => (cur === msg ? null : cur)), 2500);
  };

  const flashError = (msg: string) => {
    setActionError(msg);
    setActionMessage(null);
    window.setTimeout(() => setActionError((cur) => (cur === msg ? null : cur)), 4000);
  };

  const withBusy = async (key: string, fn: () => Promise<void>) => {
    setActionBusy(key);
    try {
      await fn();
    } finally {
      setActionBusy(null);
    }
  };

  const handleCopyPlayerId = async () => {
    if (!me?.player_id) return;
    try {
      await navigator.clipboard.writeText(me.player_id);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1600);
    } catch {
      flashError('Could not copy — long-press the player ID to copy it.');
    }
  };

  const handleAddFriend = (p: PublicProfile) =>
    withBusy(`add:${p.username}`, async () => {
      try {
        await addFriend({ username: p.username });
        flashSuccess(`Friend request sent to ${p.username}.`);
        refreshAll();
        if (searchState.result) {
          // Re-run search in place after refresh by clearing the query
          setSearchQuery((q) => `${q} `);
          window.setTimeout(() => setSearchQuery((q) => q.trim()), 0);
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Could not add friend';
        flashError(message);
      }
    });

  const handleRemoveFriend = (p: PublicProfile) =>
    withBusy(`remove:${p.username}`, async () => {
      try {
        await removeFriend({ username: p.username });
        flashSuccess(`Removed ${p.username} from friends.`);
        refreshAll();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Could not remove friend';
        flashError(message);
      }
    });

  const handleAccept = (req: FriendRequestItem) =>
    withBusy(`accept:${req.id}`, async () => {
      try {
        await acceptFriendRequest(req.id);
        flashSuccess(`You and ${req.player.username} are now friends.`);
        refreshAll();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Could not accept';
        flashError(message);
      }
    });

  const handleDecline = (req: FriendRequestItem) =>
    withBusy(`decline:${req.id}`, async () => {
      try {
        await declineFriendRequest(req.id);
        flashSuccess('Request declined.');
        refreshAll();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Could not decline';
        flashError(message);
      }
    });

  const handleCancel = (req: FriendRequestItem) =>
    withBusy(`cancel:${req.id}`, async () => {
      try {
        await cancelFriendRequest(req.id);
        flashSuccess('Request cancelled.');
        refreshAll();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Could not cancel';
        flashError(message);
      }
    });

  const openMailDetail = (m: MailMessageItem) =>
    withBusy(`mail-open:${m.id}`, async () => {
      try {
        const res = await fetchMailMessage(m.id);
        setOpenMail(res.message);
        // Sync unread in local state
        setMail((prev) =>
          prev
            ? {
                ...prev,
                unread: res.unread,
                messages: prev.messages.map((x) =>
                  x.id === m.id ? { ...x, is_read: true } : x,
                ),
              }
            : prev,
        );
        setMe((prev) => (prev ? { ...prev, unread_mail: res.unread } : prev));
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Could not open message';
        flashError(message);
      }
    });

  const handleClaim = (m: MailMessageItem) =>
    withBusy(`claim:${m.id}`, async () => {
      try {
        const res = await claimMailReward(m.id);
        flashSuccess(
          res.already_claimed
            ? `Already claimed — ${res.amount} coins added earlier.`
            : `Claimed ${res.amount} coins. Balance: ${res.balance}.`,
        );
        setOpenMail(null);
        refreshAll();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Could not claim reward';
        flashError(message);
      }
    });

  const handleDeleteMail = (m: MailMessageItem) =>
    withBusy(`delete:${m.id}`, async () => {
      try {
        await deleteMailMessage(m.id);
        flashSuccess('Message deleted.');
        if (openMail?.id === m.id) setOpenMail(null);
        refreshAll();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Could not delete message';
        flashError(message);
      }
    });

  const handleMarkAllRead = () =>
    withBusy('read-all', async () => {
      try {
        await markMailRead();
        flashSuccess('All messages marked as read.');
        refreshAll();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Could not mark messages';
        flashError(message);
      }
    });

  const handleDeleteRead = () =>
    withBusy('delete-read', async () => {
      try {
        await deleteMailBulk({ read_only: true });
        flashSuccess('Read messages deleted.');
        refreshAll();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Could not delete messages';
        flashError(message);
      }
    });

  const handleSendGift = () => {
    if (!giftRecipient) {
      setGiftError('Pick a friend to send the gift to.');
      return;
    }
    if (giftMode === 'coins') {
      if (!giftCatalog) return;
      if (coinAmount < giftCatalog.coins.min || coinAmount > giftCatalog.coins.max) {
        setGiftError(
          `Amount must be between ${giftCatalog.coins.min} and ${giftCatalog.coins.max}.`,
        );
        return;
      }
    }
    if (giftMode === 'ticket') {
      if (!ticketType) {
        setGiftError('Choose a ticket to send.');
        return;
      }
      if (selectedTicket && selectedTicket.owned <= 0) {
        setGiftError(`You don't own any ${selectedTicket.label} tickets.`);
        return;
      }
    }

    setGiftError(null);
    setGiftSuccess(null);
    setGiftSending(true);

    const run =
      giftMode === 'coins'
        ? sendCoinGift({ recipient: giftRecipient, amount: coinAmount })
        : sendTicketGift({ recipient: giftRecipient, ticket_type: ticketType });

    run
      .then((res) => {
        if ('amount_received' in res) {
          setGiftSuccess(
            `Sent ${res.amount_received} coins to ${res.recipient}. New balance: ${res.new_balance}.`,
          );
        } else {
          const label =
            ticketOptions.find((t) => t.type === res.ticket_type)?.label ??
            res.ticket_type;
          setGiftSuccess(`Sent 1 ${label} ticket to ${res.recipient}.`);
        }
        refreshAll();
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Could not send gift';
        setGiftError(message);
      })
      .finally(() => setGiftSending(false));
  };

  const handleChangeUsername = () => {
    const trimmed = newUsername.trim();
    if (!trimmed) {
      setUsernameError('Enter a new username.');
      return;
    }
    if (trimmed.length < 3 || trimmed.length > 24) {
      setUsernameError('Username must be 3–24 characters.');
      return;
    }
    if (trimmed === me?.username) {
      setUsernameError('New username must be different from your current one.');
      return;
    }

    setUsernameError(null);
    setUsernameSuccess(null);
    setUsernameSaving(true);

    changeUsername(trimmed)
      .then((res) => {
        setUsernameSuccess(`Username changed to ${res.username}.`);
        updateStoredUsername(res.username);
        setShowUsernameModal(false);
        setNewUsername('');
        // Reload after short delay so the user sees the success then fresh data
        window.setTimeout(() => window.location.reload(), 900);
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Could not change username';
        setUsernameError(message);
      })
      .finally(() => setUsernameSaving(false));
  };

  if (loading) {
    return <div className="dashboard-loading">Loading social hub…</div>;
  }
  if (error) return <div className="dashboard-error">{error}</div>;
  if (!me) return null;

  const rank = me.rank;
  const heroStyle = {
    '--social-rank-color': rank?.color ?? '#18181b',
    '--social-rank-accent': rank?.accent ?? '#cbd5e1',
  } as CSSProperties;

  const giftCost =
    giftCatalog && giftMode === 'coins'
      ? coinAmount * giftCatalog.coins.cost_per_coin
      : 0;

  return (
    <div className="dashboard-page">
      <div className="dashboard-toolbar">
        <h1 className="dashboard-page-title">Social</h1>
        {actionMessage ? (
          <span className="social-toast social-toast--success">✓ {actionMessage}</span>
        ) : actionError ? (
          <span className="social-toast social-toast--error">⚠ {actionError}</span>
        ) : (
          <span className="dashboard-muted">
            {friendCount} friend{friendCount === 1 ? '' : 's'} · {unreadCount} unread ·{' '}
            {incomingCount + outgoingCount} request
            {incomingCount + outgoingCount === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {/* Me header card */}
      <div className="social-me-card" style={heroStyle}>
        <div className="social-me-top">
          <Avatar
            preset={me.avatar_preset}
            source={me.avatar_source}
            url={me.avatar_url}
            username={me.username}
            size="lg"
          />

          <div className="social-me-identity">
            <h2 className="social-me-name">{me.username}</h2>
            <div className="social-me-id-row">
              <span className="social-id-chip">
                Player ID: <strong>{me.player_id}</strong>
              </span>
              <button
                type="button"
                className="dash-btn-xs"
                onClick={handleCopyPlayerId}
              >
                {copiedId ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <div className="social-me-country">
              {countryFlag(me.country)} {me.country || 'No country set'}
              {me.is_premium ? (
                <span className="social-premium-chip">Premium</span>
              ) : null}
            </div>
          </div>

          {rank ? (
            <div className="social-me-rank">
              <RankEmblem
                tier={rank.tier}
                color={rank.color}
                accent={rank.accent}
                name={rank.full_name}
                size="md"
              />
              <div className="social-me-rank-meta">
                <span className="social-me-rank-eyebrow">Rank</span>
                <strong className="social-me-rank-name">{rank.full_name}</strong>
                <span className="dashboard-muted">
                  {rank.points.toLocaleString()} / {rank.total_points.toLocaleString()} pts
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="social-me-stats">
          <div className="social-me-stat">
            <span>Friends</span>
            <strong>
              {friendCount}
              {me.friend_limit != null ? ` / ${me.friend_limit}` : ''}
            </strong>
            {me.at_friend_limit ? (
              <em className="social-me-stat-warn">At free limit</em>
            ) : null}
          </div>
          <div className="social-me-stat">
            <span>Pending requests</span>
            <strong>{me.pending_requests}</strong>
          </div>
          <div className="social-me-stat">
            <span>Unread mail</span>
            <strong>{unreadCount}</strong>
          </div>
          <div className="social-me-stat">
            <span>Username tickets</span>
            <strong>{me.username_change.tickets_owned}</strong>
          </div>
          <div className="social-me-stat-actions">
            <button
              type="button"
              className="dash-btn-sm"
              onClick={() => {
                setUsernameError(null);
                setUsernameSuccess(null);
                setNewUsername('');
                setShowUsernameModal(true);
              }}
              disabled={!me.username_change.can_change}
              title={
                me.username_change.can_change
                  ? 'Change username'
                  : 'You need a username ticket to change your username'
              }
            >
              Change username
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="social-tabs-wrap">
        <div className="dashboard-pill-group social-tabs">
          {TABS.map((t) => {
            let badge: number | null = null;
            if (t.key === 'friends') badge = friendCount;
            if (t.key === 'requests' && incomingCount + outgoingCount > 0)
              badge = incomingCount + outgoingCount;
            if (t.key === 'mail' && unreadCount > 0) badge = unreadCount;
            return (
              <button
                key={t.key}
                type="button"
                className={`dashboard-pill${tab === t.key ? ' is-active' : ''}`}
                onClick={() => setTab(t.key)}
              >
                {t.label}
                {badge !== null ? (
                  <span
                    className={`social-tab-badge${
                      t.key === 'mail' && unreadCount > 0 ? ' is-accent' : ''
                    }`}
                  >
                    {badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Friends tab */}
      {tab === 'friends' ? (
        <div className="dashboard-chart-card">
          <div className="dashboard-toolbar">
            <h2>Friends</h2>
            <span className="dashboard-muted">
              {friendsData?.is_premium
                ? 'Premium — no friend cap'
                : `Free limit: ${friendsData?.limit ?? 20}`}
            </span>
          </div>

          {friends.length === 0 ? (
            <div className="social-empty">
              <p className="dashboard-muted">
                No friends yet. Use the <strong>Search</strong> tab to find players by
                username or player ID.
              </p>
              <button
                type="button"
                className="dash-btn-primary-sm"
                onClick={() => setTab('search')}
              >
                Find players
              </button>
            </div>
          ) : (
            <div className="social-friend-grid">
              {friends.map((f) => {
                const rankSum = f.achievement_rank ?? f.rank;
                return (
                  <div key={f.username} className="social-friend-card">
                    <div className="social-friend-top">
                      <Avatar
                        preset={f.avatar_preset}
                        source={f.avatar_source}
                        url={f.avatar_url}
                        username={f.username}
                        size="md"
                      />
                      <div className="social-friend-identity">
                        <strong className="social-friend-name">
                          {f.username}
                        </strong>
                        <span className="dashboard-muted">
                          {countryFlag(f.country)} {f.country || '—'}
                        </span>
                      </div>
                      {rankSum ? (
                        <div className="social-friend-rank">
                          <RankEmblem
                            tier={rankSum.tier}
                            color={rankSum.color}
                            accent={rankSum.accent}
                            name={rankSum.name}
                            size="sm"
                          />
                          <span className="social-friend-rank-name">
                            {rankSum.name}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className="social-friend-stats">
                      <div>
                        <span>Total</span>
                        <strong>{f.total_score.toLocaleString()}</strong>
                      </div>
                      <div>
                        <span>Best</span>
                        <strong>{f.best_score}</strong>
                      </div>
                      <div>
                        <span>Games</span>
                        <strong>{f.games_finished}</strong>
                      </div>
                      <div>
                        <span>Longest</span>
                        <strong>{f.longest_streak}d</strong>
                      </div>
                    </div>

                    <div className="social-friend-actions">
                      <button
                        type="button"
                        className="dash-btn-xs"
                        onClick={() => {
                          setGiftRecipient(f.username);
                          setGiftSuccess(null);
                          setGiftError(null);
                          setTab('gifts');
                        }}
                      >
                        Send gift
                      </button>
                      <button
                        type="button"
                        className="dash-btn-xs social-btn-danger"
                        onClick={() => handleRemoveFriend(f)}
                        disabled={actionBusy === `remove:${f.username}`}
                      >
                        {actionBusy === `remove:${f.username}`
                          ? 'Removing…'
                          : 'Remove'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* Requests tab */}
      {tab === 'requests' ? (
        <div className="social-requests-grid">
          <div className="dashboard-chart-card">
            <div className="dashboard-toolbar">
              <h2>Incoming</h2>
              <span className="dashboard-muted">{incomingCount} pending</span>
            </div>
            {requests && requests.incoming.length === 0 ? (
              <div className="dashboard-muted">No incoming requests.</div>
            ) : (
              <ul className="social-request-list">
                {requests?.incoming.map((req) => (
                  <li key={req.id} className="social-request-item">
                    <Avatar
                      preset={req.player.avatar_preset}
                      source={req.player.avatar_source}
                      url={req.player.avatar_url}
                      username={req.player.username}
                      size="md"
                    />
                    <div className="social-request-meta">
                      <strong>{req.player.username}</strong>
                      <span className="dashboard-muted">
                        {countryFlag(req.player.country)} {req.player.country || '—'}{' '}
                        · {formatDateTime(req.created_at)}
                      </span>
                      {req.message ? (
                        <p className="social-request-note">“{req.message}”</p>
                      ) : null}
                    </div>
                    <div className="social-request-actions">
                      <button
                        type="button"
                        className="dash-btn-primary-sm"
                        onClick={() => handleAccept(req)}
                        disabled={actionBusy === `accept:${req.id}`}
                      >
                        {actionBusy === `accept:${req.id}` ? 'Accepting…' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        className="dash-btn-sm social-btn-danger"
                        onClick={() => handleDecline(req)}
                        disabled={actionBusy === `decline:${req.id}`}
                      >
                        {actionBusy === `decline:${req.id}` ? 'Declining…' : 'Decline'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="dashboard-chart-card">
            <div className="dashboard-toolbar">
              <h2>Outgoing</h2>
              <span className="dashboard-muted">{outgoingCount} pending</span>
            </div>
            {requests && requests.outgoing.length === 0 ? (
              <div className="dashboard-muted">No outgoing requests.</div>
            ) : (
              <ul className="social-request-list">
                {requests?.outgoing.map((req) => (
                  <li key={req.id} className="social-request-item">
                    <Avatar
                      preset={req.player.avatar_preset}
                      source={req.player.avatar_source}
                      url={req.player.avatar_url}
                      username={req.player.username}
                      size="md"
                    />
                    <div className="social-request-meta">
                      <strong>{req.player.username}</strong>
                      <span className="dashboard-muted">
                        {countryFlag(req.player.country)} {req.player.country || '—'}{' '}
                        · sent {formatDate(req.created_at)}
                      </span>
                      {req.message ? (
                        <p className="social-request-note">“{req.message}”</p>
                      ) : null}
                    </div>
                    <div className="social-request-actions">
                      <button
                        type="button"
                        className="dash-btn-sm"
                        onClick={() => handleCancel(req)}
                        disabled={actionBusy === `cancel:${req.id}`}
                      >
                        {actionBusy === `cancel:${req.id}` ? 'Cancelling…' : 'Cancel'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {/* Search tab */}
      {tab === 'search' ? (
        <div className="dashboard-chart-card">
          <div className="dashboard-toolbar">
            <h2>Find players</h2>
            <span className="dashboard-muted">
              Search by username or player ID
            </span>
          </div>

          <input
            type="search"
            className="social-search-input"
            placeholder="e.g. flyier or 94122179"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />

          {searchState.loading ? (
            <div className="dashboard-muted" style={{ marginTop: '.75rem' }}>
              Searching…
            </div>
          ) : searchState.error ? (
            <div className="social-toast social-toast--error" style={{ marginTop: '.75rem' }}>
              ⚠ {searchState.error}
            </div>
          ) : searchState.result ? (
            searchState.result.results.length === 0 ? (
              <div className="dashboard-muted" style={{ marginTop: '.75rem' }}>
                No players matched “{searchState.result.query}”.
              </div>
            ) : (
              <ul className="social-search-list">
                {searchState.result.results.map((p) => {
                  const rel = relationBadge(p);
                  const rankSum = p.achievement_rank ?? p.rank;
                  return (
                    <li key={p.username} className="social-search-item">
                      <Avatar
                        preset={p.avatar_preset}
                        source={p.avatar_source}
                        url={p.avatar_url}
                        username={p.username}
                        size="md"
                      />
                      <div className="social-search-meta">
                        <div className="social-search-title">
                          <strong>{p.username}</strong>
                          {rel.label ? (
                            <span className={`social-relation-chip ${rel.cls}`}>
                              {rel.label}
                            </span>
                          ) : null}
                        </div>
                        <span className="dashboard-muted">
                          {countryFlag(p.country)} {p.country || '—'} ·{' '}
                          {p.total_score.toLocaleString()} pts · {p.games_finished} games
                          {rankSum ? ` · ${rankSum.name}` : ''}
                        </span>
                      </div>
                      <div className="social-search-actions">
                        {p.is_friend ? (
                          <button
                            type="button"
                            className="dash-btn-sm social-btn-danger"
                            onClick={() => handleRemoveFriend(p)}
                            disabled={actionBusy === `remove:${p.username}`}
                          >
                            {actionBusy === `remove:${p.username}` ? 'Removing…' : 'Remove'}
                          </button>
                        ) : p.request_pending ? (
                          <span className="social-search-pending">Request sent</span>
                        ) : p.request_incoming ? (
                          <span className="social-search-pending">Wants to be friends</span>
                        ) : (
                          <button
                            type="button"
                            className="dash-btn-primary-sm"
                            onClick={() => handleAddFriend(p)}
                            disabled={actionBusy === `add:${p.username}`}
                          >
                            {actionBusy === `add:${p.username}` ? 'Sending…' : 'Add friend'}
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          ) : (
            <div className="dashboard-muted" style={{ marginTop: '.75rem' }}>
              Enter a username or player ID to search.
            </div>
          )}
        </div>
      ) : null}

      {/* Mail tab */}
      {tab === 'mail' ? (
        <div className="dashboard-chart-card">
          <div className="dashboard-toolbar">
            <h2>Mail</h2>
            <div className="social-mail-actions">
              <button
                type="button"
                className="dash-btn-sm"
                onClick={handleMarkAllRead}
                disabled={actionBusy === 'read-all' || unreadCount === 0}
              >
                {actionBusy === 'read-all' ? 'Marking…' : 'Mark all read'}
              </button>
              <button
                type="button"
                className="dash-btn-sm social-btn-danger"
                onClick={handleDeleteRead}
                disabled={actionBusy === 'delete-read'}
              >
                {actionBusy === 'delete-read' ? 'Deleting…' : 'Delete read'}
              </button>
            </div>
          </div>

          {!mail || mail.messages.length === 0 ? (
            <div className="dashboard-muted">Your inbox is empty.</div>
          ) : (
            <ul className="social-mail-list">
              {mail.messages.map((m) => {
                const claimable = isMailClaimable(m);
                const sender = mailSenderLabel(m);
                return (
                  <li
                    key={m.id}
                    className={`social-mail-item${m.is_read ? '' : ' is-unread'}`}
                  >
                    <button
                      type="button"
                      className="social-mail-row"
                      onClick={() => openMailDetail(m)}
                    >
                      <div className="social-mail-head">
                        {!m.is_read ? <span className="social-mail-dot" /> : null}
                        <span className={`social-mail-cat social-mail-cat--${m.category}`}>
                          {categoryLabel(m.category)}
                        </span>
                        {m.reward_amount ? (
                          <span className="social-mail-reward-chip">
                            +{m.reward_amount} {m.reward_kind === 'daily_ranking' ? 'coins' : 'reward'}
                          </span>
                        ) : null}
                        {m.claimed_at ? (
                          <span className="social-mail-claimed-chip">Claimed</span>
                        ) : null}
                      </div>
                      <div className="social-mail-subject">{m.subject}</div>
                      <div className="social-mail-preview">
                        {m.body.replace(/\s+/g, ' ').slice(0, 120)}
                        {m.body.length > 120 ? '…' : ''}
                      </div>
                      <div className="social-mail-meta">
                        <span>
                          {sender ? `From ${sender} · ` : ''}
                          {formatDateTime(m.created_at)}
                        </span>
                      </div>
                    </button>

                    <div className="social-mail-item-actions">
                      {claimable ? (
                        <button
                          type="button"
                          className="dash-btn-primary-sm"
                          onClick={() => handleClaim(m)}
                          disabled={actionBusy === `claim:${m.id}`}
                        >
                          {actionBusy === `claim:${m.id}`
                            ? 'Claiming…'
                            : `Claim ${m.reward_amount} coins`}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="dash-btn-xs social-btn-danger"
                        onClick={() => handleDeleteMail(m)}
                        disabled={actionBusy === `delete:${m.id}`}
                      >
                        {actionBusy === `delete:${m.id}` ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      {/* Gifts tab */}
      {tab === 'gifts' ? (
        <div className="social-gifts-wrap">
          <div className="dashboard-chart-card">
            <div className="dashboard-toolbar">
              <h2>Send a gift</h2>
              <span className="dashboard-muted">
                Balance: {giftCatalog?.balance.toLocaleString() ?? '—'} coins
              </span>
            </div>

            <div className="social-gift-config">
              <label className="social-gift-field">
                <span>Recipient</span>
                <select
                  className="dashboard-select"
                  value={giftRecipient}
                  onChange={(e) => setGiftRecipient(e.target.value)}
                >
                  <option value="">Select a friend</option>
                  {friends.map((f) => (
                    <option key={f.username} value={f.username}>
                      {f.username}
                    </option>
                  ))}
                </select>
              </label>

              <div className="social-gift-field">
                <span>Gift type</span>
                <div className="dashboard-pill-group">
                  <button
                    type="button"
                    className={`dashboard-pill${giftMode === 'coins' ? ' is-active' : ''}`}
                    onClick={() => setGiftMode('coins')}
                  >
                    Coins
                  </button>
                  <button
                    type="button"
                    className={`dashboard-pill${giftMode === 'ticket' ? ' is-active' : ''}`}
                    onClick={() => setGiftMode('ticket')}
                  >
                    Ticket
                  </button>
                </div>
              </div>
            </div>

            {giftMode === 'coins' && giftCatalog ? (
              <div className="social-gift-panel">
                <div className="social-gift-amount-row">
                  <input
                    type="range"
                    min={giftCatalog.coins.min}
                    max={giftCatalog.coins.max}
                    value={coinAmount}
                    onChange={(e) => setCoinAmount(Number(e.target.value))}
                    className="social-gift-slider"
                  />
                  <input
                    type="number"
                    min={giftCatalog.coins.min}
                    max={giftCatalog.coins.max}
                    value={coinAmount}
                    onChange={(e) => setCoinAmount(Number(e.target.value))}
                    className="social-gift-num"
                  />
                </div>
                <div className="social-gift-meta">
                  <span>
                    Recipient receives{' '}
                    <strong>{coinAmount} coins</strong>
                  </span>
                  <span>
                    You pay <strong>{giftCost} coins</strong> (
                    {giftCatalog.coins.cost_per_coin}× cost)
                  </span>
                  <span className="dashboard-muted">
                    {giftCatalog.coins.cooldown_hours}h cooldown per recipient
                  </span>
                </div>
              </div>
            ) : null}

            {giftMode === 'ticket' ? (
              <div className="social-gift-panel">
                {ticketOptions.length === 0 ? (
                  <div className="dashboard-muted">No ticket types available.</div>
                ) : (
                  <>
                    <label className="social-gift-field">
                      <span>Ticket type</span>
                      <select
                        className="dashboard-select"
                        value={ticketType}
                        onChange={(e) => setTicketType(e.target.value)}
                      >
                        <option value="">Choose a ticket</option>
                        {ticketOptions.map((t) => (
                          <option key={t.type} value={t.type}>
                            {t.label} — owned: {t.owned}
                          </option>
                        ))}
                      </select>
                    </label>

                    {selectedTicket ? (
                      <div className="social-gift-meta">
                        <span>
                          Your stock: <strong>{selectedTicket.owned}</strong>
                        </span>
                        <span className="dashboard-muted">
                          Shop price: {selectedTicket.price} coins
                        </span>
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            ) : null}

            {giftError ? (
              <div className="social-toast social-toast--error" style={{ marginTop: '.75rem' }}>
                ⚠ {giftError}
              </div>
            ) : null}

            {giftSuccess ? (
              <div className="social-toast social-toast--success" style={{ marginTop: '.75rem' }}>
                ✓ {giftSuccess}
              </div>
            ) : null}

            <div className="social-gift-actions">
              <button
                type="button"
                className="dash-btn-primary-sm"
                onClick={handleSendGift}
                disabled={giftSending || friends.length === 0}
              >
                {giftSending ? 'Sending…' : 'Send gift'}
              </button>
              {friends.length === 0 ? (
                <span className="dashboard-muted">
                  Add a friend first — you can only gift friends.
                </span>
              ) : null}
            </div>
          </div>

          <div className="dashboard-chart-card">
            <h2>Catalog</h2>
            {giftCatalog ? (
              <>
                <div className="social-gift-catalog-row">
                  <span>Balance</span>
                  <strong>{giftCatalog.balance.toLocaleString()} coins</strong>
                </div>
                {ticketOptions.map((t) => (
                  <div key={t.type} className="social-gift-catalog-row">
                    <span>{t.label}</span>
                    <strong>
                      owned {t.owned} · {t.price} coins
                    </strong>
                  </div>
                ))}
              </>
            ) : null}
            <p className="dashboard-muted" style={{ marginTop: '.75rem', fontSize: '.8rem' }}>
              Coins cost {giftCatalog?.coins.cost_per_coin ?? 2}× to send, and recipients
              can be gifted once every {giftCatalog?.coins.cooldown_hours ?? 24} hours.
            </p>
          </div>
        </div>
      ) : null}

      {/* Mail detail modal */}
      {openMail
        ? createPortal(
            <div
              className="ach-modal-backdrop"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setOpenMail(null);
              }}
            >
              <div className="ach-modal social-mail-modal" role="dialog" aria-modal="true">
                <div className="ach-modal-header">
                  <div className="ach-modal-title-wrap">
                    <span className={`social-mail-cat social-mail-cat--${openMail.category}`}>
                      {categoryLabel(openMail.category)}
                    </span>
                    <h3 className="ach-modal-title">{openMail.subject}</h3>
                    <span className="ach-modal-series">
                      {mailSenderLabel(openMail)
                        ? `From ${mailSenderLabel(openMail)} · `
                        : ''}
                      {formatDateTime(openMail.created_at)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ach-modal-close"
                    onClick={() => setOpenMail(null)}
                    aria-label="Close"
                  >
                    ×
                  </button>
                </div>

                <div className="ach-modal-body">
                  <p className="social-mail-body-text">{openMail.body}</p>

                  {openMail.reward_amount ? (
                    <div className="ach-modal-progress">
                      <div className="ach-modal-progress-head">
                        <span>Reward</span>
                        <strong>
                          +{openMail.reward_amount}{' '}
                          {openMail.reward_kind === 'daily_ranking' ? 'coins' : ''}
                        </strong>
                      </div>
                      {openMail.claimed_at ? (
                        <span className="dashboard-muted" style={{ fontSize: '.78rem' }}>
                          Claimed on {formatDateTime(openMail.claimed_at)}
                        </span>
                      ) : isMailClaimable(openMail) ? (
                        <button
                          type="button"
                          className="dash-btn-primary-sm"
                          onClick={() => handleClaim(openMail)}
                          disabled={actionBusy === `claim:${openMail.id}`}
                          style={{ marginTop: '.5rem' }}
                        >
                          {actionBusy === `claim:${openMail.id}`
                            ? 'Claiming…'
                            : `Claim ${openMail.reward_amount} coins`}
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="social-mail-modal-actions">
                    <button
                      type="button"
                      className="dash-btn-sm social-btn-danger"
                      onClick={() => handleDeleteMail(openMail)}
                      disabled={actionBusy === `delete:${openMail.id}`}
                    >
                      Delete message
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {/* Username change modal */}
      {showUsernameModal
        ? createPortal(
            <div
              className="ach-modal-backdrop"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget && !usernameSaving) {
                  setShowUsernameModal(false);
                }
              }}
            >
              <div className="ach-modal" role="dialog" aria-modal="true" style={{ maxWidth: 480 }}>
                <div className="ach-modal-header">
                  <div className="ach-modal-title-wrap">
                    <h3 className="ach-modal-title">Change username</h3>
                    <span className="ach-modal-series">
                      You have {me.username_change.tickets_owned} username ticket
                      {me.username_change.tickets_owned === 1 ? '' : 's'}.
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ach-modal-close"
                    onClick={() => setShowUsernameModal(false)}
                    disabled={usernameSaving}
                    aria-label="Close"
                  >
                    ×
                  </button>
                </div>

                <div className="ach-modal-body">
                  <label className="social-gift-field">
                    <span>New username</span>
                    <input
                      type="text"
                      className="ach-search-input"
                      placeholder="3–24 characters, letters/numbers/._-"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      disabled={usernameSaving}
                      autoFocus
                    />
                  </label>

                  {usernameError ? (
                    <div className="social-toast social-toast--error">⚠ {usernameError}</div>
                  ) : null}
                  {usernameSuccess ? (
                    <div className="social-toast social-toast--success">✓ {usernameSuccess}</div>
                  ) : null}

                  <div className="social-mail-modal-actions">
                    <button
                      type="button"
                      className="dash-btn-sm"
                      onClick={() => setShowUsernameModal(false)}
                      disabled={usernameSaving}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="dash-btn-primary-sm"
                      onClick={handleChangeUsername}
                      disabled={usernameSaving}
                    >
                      {usernameSaving ? 'Changing…' : 'Change username'}
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}