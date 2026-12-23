import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import StatCard from '../components/dashboard/StatCard';
import RankEmblem from '../components/dashboard/RankEmblem';
import {
  fetchAchievementDetail,
  fetchAchievementsCatalog,
  fetchMyRank,
  fetchRanksLadder,
  fetchUnseenAchievements,
  markAchievementsSeen,
} from '../api/achievements';
import type {
  AchievementDetail,
  AchievementItem,
  AchievementTier,
  RankPayload,
  RankStage,
  RanksLadderResponse,
  UnseenAchievement,
} from '../types/achievements';

const TIER_ORDER: AchievementTier[] = [
  'bronze',
  'silver',
  'gold',
  'platinum',
  'diamond',
];

const TIER_META: Record<
  AchievementTier,
  { label: string; color: string; soft: string; border: string }
> = {
  bronze: { label: 'Bronze', color: '#b45309', soft: '#fff7ed', border: '#fed7aa' },
  silver: { label: 'Silver', color: '#64748b', soft: '#f8fafc', border: '#cbd5e1' },
  gold: { label: 'Gold', color: '#d97706', soft: '#fffbeb', border: '#fde68a' },
  platinum: { label: 'Platinum', color: '#0891b2', soft: '#ecfeff', border: '#a5f3fc' },
  diamond: { label: 'Diamond', color: '#7c3aed', soft: '#f5f3ff', border: '#ddd6fe' },
};

const SERIES_META: Record<string, { name: string; description: string }> = {
  classic_count: { name: 'Classic Games', description: 'Complete Classic Sudoku games to climb this ladder.' },
  killer_count: { name: 'Killer Games', description: 'Complete Killer Sudoku games.' },
  difficulty: { name: 'Difficulty Path', description: 'Progress through the difficulty tiers.' },
  expert_mastery: { name: 'Expert Mastery', description: 'The hardest Expert-mode feats.' },
  total_score: { name: 'Lifetime Points', description: 'Accumulate score across all your games.' },
  single_game: { name: 'Single Game Score', description: 'Score high in a single game.' },
  clean_games: { name: 'Clean Games', description: 'Complete games without a single mistake.' },
  hintless_games: { name: 'Hintless Games', description: 'Complete games without using hints.' },
  daily_streak: { name: 'Daily Streak', description: 'Play on consecutive days.' },
  friends: { name: 'Friends', description: 'Grow your friends list.' },
  messages: { name: 'Messages', description: 'Reach out to other players.' },
  ranking: { name: 'Rankings', description: 'Climb the leaderboards.' },
  days_active: { name: 'Days Active', description: 'Come back day after day.' },
  hours_played: { name: 'Time Played', description: 'Log hours in the game.' },
  special: { name: 'Special', description: 'One-off achievements.' },
};

const SERIES_ORDER = Object.keys(SERIES_META);

type StatusFilter = 'all' | 'unlocked' | 'locked' | 'in_progress' | 'unseen';
type TierFilter = 'all' | AchievementTier;

interface LadderTierGroup {
  tier: number;
  name: string;
  slug: string;
  color: string;
  accent: string;
  description: string;
  stages: RankStage[];
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '').replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(0, 0, 0, ${alpha})`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// function formatDateTime(iso: string): string {
//   const d = new Date(iso);
//   if (Number.isNaN(d.getTime())) return '';
//   return d.toLocaleDateString(undefined, {
//     month: 'short',
//     day: 'numeric',
//     hour: '2-digit',
//     minute: '2-digit',
//   });
// }

function seriesDisplayName(slug: string): string {
  if (SERIES_META[slug]) return SERIES_META[slug].name;
  return slug
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function seriesDisplayDesc(slug: string): string {
  return SERIES_META[slug]?.description ?? '';
}

function progressPercent(a: AchievementItem): number {
  if (a.unlocked) return 100;
  if (a.progress === null || a.target <= 0) return 0;
  return Math.min(100, Math.round((a.progress / a.target) * 100));
}

function isInProgress(a: AchievementItem): boolean {
  return (
    !a.unlocked &&
    a.progress !== null &&
    a.progress > 0 &&
    a.progress < a.target
  );
}

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [unseen, setUnseen] = useState<UnseenAchievement[]>([]);
  const [rank, setRank] = useState<RankPayload | null>(null);
  const [ladder, setLadder] = useState<RanksLadderResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [seriesFilter, setSeriesFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');

  const [markingSeen, setMarkingSeen] = useState(false);

  const [selected, setSelected] = useState<AchievementItem | null>(null);
  const [detail, setDetail] = useState<AchievementDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchAchievementsCatalog(),
      fetchUnseenAchievements().catch(() => [] as UnseenAchievement[]),
      fetchMyRank().catch(() => null),
      fetchRanksLadder().catch(() => null),
    ])
      .then(([catalog, unseenData, rankData, ladderData]) => {
        if (cancelled) return;
        setAchievements(catalog);
        setUnseen(unseenData);
        setRank(rankData);
        setLadder(ladderData);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Failed to load achievements';
        setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Modal helpers
  useEffect(() => {
    if (!selected) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelected(null);
        setDetail(null);
        setDetailError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  useEffect(() => {
    if (!selected) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [selected]);

  const currentRank = rank ?? ladder?.current ?? null;

  const unseenSlugs = useMemo(
    () => new Set(unseen.map((u) => u.slug)),
    [unseen],
  );

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements],
  );
  const totalCount = achievements.length;
  const completionPct =
    totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  const tierStats = useMemo(
    () =>
      TIER_ORDER.map((tier) => {
        const list = achievements.filter((a) => a.tier === tier);
        const unlocked = list.filter((a) => a.unlocked).length;
        return { tier, total: list.length, unlocked };
      }),
    [achievements],
  );

  const seriesOptions = useMemo(() => {
    const set = new Set(achievements.map((a) => a.series));
    return Array.from(set).sort((a, b) => {
      const ia = SERIES_ORDER.indexOf(a);
      const ib = SERIES_ORDER.indexOf(b);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }, [achievements]);

  const seriesProgressMap = useMemo(() => {
    const map: Record<string, { total: number; unlocked: number }> = {};
    for (const a of achievements) {
      if (!map[a.series]) map[a.series] = { total: 0, unlocked: 0 };
      map[a.series].total += 1;
      if (a.unlocked) map[a.series].unlocked += 1;
    }
    return map;
  }, [achievements]);

  const filteredAchievements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return achievements.filter((a) => {
      if (seriesFilter !== 'all' && a.series !== seriesFilter) return false;
      if (tierFilter !== 'all' && a.tier !== tierFilter) return false;
      if (statusFilter === 'unlocked' && !a.unlocked) return false;
      if (statusFilter === 'locked' && a.unlocked) return false;
      if (statusFilter === 'in_progress' && !isInProgress(a)) return false;
      if (statusFilter === 'unseen' && !unseenSlugs.has(a.slug)) return false;
      if (q) {
        const haystack = `${a.name} ${a.description} ${a.slug} ${a.series}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    achievements,
    seriesFilter,
    tierFilter,
    statusFilter,
    search,
    unseenSlugs,
  ]);

  const groupedBySeries = useMemo(() => {
    const map = new Map<string, AchievementItem[]>();
    for (const a of filteredAchievements) {
      if (!map.has(a.series)) map.set(a.series, []);
      map.get(a.series)!.push(a);
    }
    const groups = Array.from(map.entries()).map(([slug, items]) => ({
      slug,
      name: seriesDisplayName(slug),
      description: seriesDisplayDesc(slug),
      items: items.sort(
        (a, b) =>
          a.series_order - b.series_order ||
          a.sort_order - b.sort_order ||
          a.slug.localeCompare(b.slug),
      ),
    }));
    groups.sort((a, b) => {
      const ia = SERIES_ORDER.indexOf(a.slug);
      const ib = SERIES_ORDER.indexOf(b.slug);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
    return groups;
  }, [filteredAchievements]);

  const ladderTiers = useMemo<LadderTierGroup[]>(() => {
    if (!ladder) return [];
    const map = new Map<number, LadderTierGroup>();
    for (const stage of ladder.stages) {
      if (!map.has(stage.tier)) {
        map.set(stage.tier, {
          tier: stage.tier,
          name: stage.name,
          slug: stage.slug,
          color: stage.color,
          accent: stage.accent,
          description: stage.description,
          stages: [],
        });
      }
      map.get(stage.tier)!.stages.push(stage);
    }
    return Array.from(map.values()).sort((a, b) => a.tier - b.tier);
  }, [ladder]);

  const openDetail = (item: AchievementItem) => {
    setSelected(item);
    setDetail(null);
    setDetailError(null);

    if (item.is_hidden && !item.unlocked) {
      return;
    }

    fetchAchievementDetail(item.slug)
      .then((d) => setDetail(d))
      .catch(() => setDetailError('Could not load series details.'));
  };

  const closeDetail = () => {
    setSelected(null);
    setDetail(null);
    setDetailError(null);
  };

  const handleMarkAllSeen = async () => {
    setMarkingSeen(true);
    try {
      await markAchievementsSeen();
      setUnseen([]);
    } catch {
      // ignore network error; user can retry
    } finally {
      setMarkingSeen(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-loading">Loading achievements…</div>
    );
  }

  if (error) {
    return <div className="dashboard-error">{error}</div>;
  }

  const heroStyle = currentRank
    ? ({
        '--rank-color': currentRank.color,
        '--rank-accent': currentRank.accent,
        '--rank-soft': hexToRgba(currentRank.color, 0.14),
        '--rank-glow': hexToRgba(currentRank.color, 0.32),
      } as CSSProperties)
    : undefined;

  const modalStyle = selected
    ? ({
        '--tier-color': TIER_META[selected.tier].color,
        '--tier-soft': TIER_META[selected.tier].soft,
        '--tier-border': TIER_META[selected.tier].border,
      } as CSSProperties)
    : undefined;

  return (
    <div className="dashboard-page">
      <div className="dashboard-toolbar">
        <h1 className="dashboard-page-title">Achievements</h1>
        <span className="dashboard-muted">
          {unlockedCount.toLocaleString()} / {totalCount.toLocaleString()} unlocked ·{' '}
          {completionPct}% complete
        </span>
      </div>

      {/* Rank hero + ladder */}
      {currentRank ? (
        <div className="ach-hero" style={heroStyle}>
          <div className="rank-hero-main">
            <div className="rank-hero-emblem-wrap">
              <RankEmblem
                tier={currentRank.tier}
                color={currentRank.color}
                accent={currentRank.accent}
                name={currentRank.full_name}
                size="xl"
                spin={currentRank.tier === 9}
              />
            </div>

            <div className="rank-hero-info">
              <div className="rank-hero-eyebrow">Current Rank</div>
              <h2 className="rank-hero-title">{currentRank.full_name}</h2>
              <p className="rank-hero-desc">{currentRank.description}</p>

              <div className="rank-hero-points-row">
                <span>
                  <strong>{currentRank.points.toLocaleString()}</strong> /{' '}
                  {currentRank.total_points.toLocaleString()} pts
                </span>
                <span className="dashboard-muted">
                  Stage {currentRank.stage_index + 1} of{' '}
                  {currentRank.total_stages}
                </span>
              </div>

              <div className="rank-progress-track">
                <div
                  className="rank-progress-fill"
                  style={{ width: `${currentRank.progress_pct}%` }}
                />
              </div>

              {currentRank.next_rank ? (
                <p className="rank-hero-next">
                  {currentRank.to_next.toLocaleString()} pts to{' '}
                  <strong>{currentRank.next_rank.full_name}</strong>
                  <span className="dashboard-muted">
                    {' '}
                    ({currentRank.next_rank.points_required.toLocaleString()} total)
                  </span>
                </p>
              ) : (
                <p className="rank-hero-next">
                  Maximum rank reached — you are the Grid Sovereign.
                </p>
              )}
            </div>
          </div>

          {ladderTiers.length > 0 ? (
            <div className="rank-ladder">
              {ladderTiers.map((t) => {
                const isCurrent = currentRank.tier === t.tier;
                const isReached = t.tier <= currentRank.tier;
                const tierStyle = {
                  '--tier-color': t.color,
                  '--tier-color-soft': hexToRgba(t.color, 0.16),
                  '--tier-glow': hexToRgba(t.color, 0.28),
                } as CSSProperties;

                return (
                  <div
                    key={t.tier}
                    className={`rank-tier-card${isCurrent ? ' is-current' : ''}${
                      isReached ? ' is-reached' : ''
                    }`}
                    style={tierStyle}
                  >
                    <RankEmblem
                      tier={t.tier}
                      color={t.color}
                      accent={t.accent}
                      name={t.name}
                      size="sm"
                    />
                    <div className="rank-tier-name">{t.name}</div>
                    <div className="rank-tier-stages">
                      {t.stages.map((stage) => {
                        const stageReached = stage.index <= currentRank.stage_index;
                        const stageActive = stage.index === currentRank.stage_index;
                        return (
                          <span
                            key={stage.index}
                            className={`rank-stage-pill${
                              stageReached ? ' is-reached' : ''
                            }${stageActive ? ' is-active' : ''}`}
                            title={`${stage.full_name} — ${stage.points_required.toLocaleString()} pts`}
                          >
                            {stage.numeral}
                          </span>
                        );
                      })}
                    </div>
                    <div className="rank-tier-points">
                      {t.stages[0].points_required.toLocaleString()}+ pts
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* KPI cards */}
      <div className="dashboard-kpi-grid">
        <StatCard
          label="Unlocked"
          value={`${unlockedCount} / ${totalCount}`}
          hint={`${completionPct}% complete`}
          accent="success"
        />
        <StatCard
          label="Achievement Points"
          value={
            currentRank
              ? `${currentRank.points.toLocaleString()} / ${currentRank.total_points.toLocaleString()}`
              : '—'
          }
          hint="Total earned"
          accent="info"
        />
        <StatCard
          label="Unseen"
          value={unseen.length.toLocaleString()}
          hint={unseen.length > 0 ? 'New achievements to review' : 'All caught up'}
          accent="warn"
        />
        <StatCard
          label="Current Rank"
          value={currentRank ? currentRank.full_name : '—'}
          hint={currentRank ? `Tier ${currentRank.tier} of 9` : undefined}
        />
      </div>

      {/* Tier breakdown */}
      <div className="dashboard-chart-card">
        <h2>Tier Breakdown</h2>
        <div className="ach-tier-grid">
          {tierStats.map((stat) => {
            const meta = TIER_META[stat.tier];
            const pct =
              stat.total > 0
                ? Math.round((stat.unlocked / stat.total) * 100)
                : 0;
            return (
              <div
                key={stat.tier}
                className="ach-tier-stat"
                style={{ '--tier-color': meta.color } as CSSProperties}
              >
                <div className="ach-tier-stat-top">
                  <span
                    className={`ach-tier-badge ach-tier-badge--${stat.tier}`}
                  >
                    {meta.label}
                  </span>
                  <span className="ach-tier-stat-count">
                    {stat.unlocked}/{stat.total}
                  </span>
                </div>
                <div className="ach-tier-stat-bar">
                  <div
                    className="ach-tier-stat-fill"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="dashboard-muted" style={{ fontSize: '.68rem' }}>
                  {pct}% unlocked
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Unseen banner */}
      {unseen.length > 0 ? (
        <div className="ach-unseen-card">
          <div className="ach-unseen-head">
            <div>
              <h2>New achievements</h2>
              <p className="dashboard-muted">
                You have {unseen.length} newly unlocked achievement
                {unseen.length === 1 ? '' : 's'} to review.
              </p>
            </div>
            <button
              type="button"
              className="dash-btn-sm dash-btn-primary-sm"
              onClick={handleMarkAllSeen}
              disabled={markingSeen}
            >
              {markingSeen ? 'Marking…' : 'Mark all as seen'}
            </button>
          </div>

          <div className="ach-unseen-list">
            {unseen.map((u) => (
              <button
                key={u.slug}
                type="button"
                className="ach-unseen-item"
                onClick={() => {
                  const item = achievements.find((a) => a.slug === u.slug);
                  if (item) openDetail(item);
                }}
              >
                <span className={`ach-tier-badge ach-tier-badge--${u.tier}`}>
                  {TIER_META[u.tier]?.label ?? u.tier}
                </span>
                <span className="ach-unseen-item-name">{u.name}</span>
                <span className="ach-unseen-item-pts">+{u.points} pts</span>
                {u.reward_coins > 0 ? (
                  <span className="ach-unseen-item-reward">
                    {u.reward_coins} coins
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Filters */}
      <div className="dashboard-chart-card ach-filter-card">
        <div className="ach-filters-row">
          <label className="ach-filter ach-search-wrap">
            <span>Search</span>
            <input
              type="search"
              className="ach-search-input"
              placeholder="Search achievements…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>

          <label className="ach-filter">
            <span>Series</span>
            <select
              className="dashboard-select"
              value={seriesFilter}
              onChange={(e) => setSeriesFilter(e.target.value)}
            >
              <option value="all">All series</option>
              {seriesOptions.map((slug) => (
                <option key={slug} value={slug}>
                  {seriesDisplayName(slug)}
                </option>
              ))}
            </select>
          </label>

          <label className="ach-filter">
            <span>Tier</span>
            <select
              className="dashboard-select"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as TierFilter)}
            >
              <option value="all">All tiers</option>
              {TIER_ORDER.map((t) => (
                <option key={t} value={t}>
                  {TIER_META[t].label}
                </option>
              ))}
            </select>
          </label>

          <div className="ach-filter">
            <span>Status</span>
            <div className="dashboard-pill-group">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'unlocked', label: 'Unlocked' },
                  { key: 'in_progress', label: 'In progress' },
                  { key: 'locked', label: 'Locked' },
                  { key: 'unseen', label: 'Unseen' },
                ] as { key: StatusFilter; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`dashboard-pill${
                    statusFilter === opt.key ? ' is-active' : ''
                  }`}
                  onClick={() => setStatusFilter(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="dashboard-muted" style={{ marginTop: '.75rem' }}>
          Showing {filteredAchievements.length} of {totalCount} achievements
        </p>
      </div>

      {/* Series groups */}
      {groupedBySeries.length === 0 ? (
        <div className="dashboard-chart-card">
          <div className="dashboard-muted">
            No achievements match the current filters.
          </div>
        </div>
      ) : (
        <div className="ach-series-list">
          {groupedBySeries.map((group) => {
            const overall = seriesProgressMap[group.slug] ?? {
              total: group.items.length,
              unlocked: 0,
            };
            const seriesPct =
              overall.total > 0
                ? Math.round((overall.unlocked / overall.total) * 100)
                : 0;

            return (
              <section key={group.slug} className="ach-series-section">
                <div className="ach-series-head">
                  <div className="ach-series-title-wrap">
                    <h2 className="ach-series-title">{group.name}</h2>
                    {group.description ? (
                      <p className="ach-series-desc">{group.description}</p>
                    ) : null}
                  </div>

                  <div className="ach-series-progress-wrap">
                    <div className="ach-series-progress-track">
                      <div
                        className="ach-series-progress-fill"
                        style={{ width: `${seriesPct}%` }}
                      />
                    </div>
                    <span className="ach-series-progress-label">
                      {overall.unlocked}/{overall.total} · {seriesPct}%
                    </span>
                  </div>
                </div>

                <div className="ach-grid">
                  {group.items.map((a) => {
                    const pct = progressPercent(a);
                    const hiddenLocked = a.is_hidden && !a.unlocked;
                    const unseenFlag = unseenSlugs.has(a.slug);
                    const tierMeta = TIER_META[a.tier];

                    return (
                      <button
                        key={a.slug}
                        type="button"
                        className={[
                          'ach-card',
                          `ach-card--${a.tier}`,
                          a.unlocked ? 'is-unlocked' : 'is-locked',
                          hiddenLocked ? 'is-hidden-locked' : '',
                          unseenFlag ? 'is-unseen' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => openDetail(a)}
                      >
                        <div className="ach-card-top">
                          <span className={`ach-tier-badge ach-tier-badge--${a.tier}`}>
                            {tierMeta.label}
                          </span>
                          <span className="ach-card-top-right">
                            {unseenFlag ? (
                              <span className="ach-new-dot" title="New" />
                            ) : null}
                            <span className="ach-points-pill">
                              +{a.points} pts
                            </span>
                          </span>
                        </div>

                        <div className="ach-card-name">
                          {a.name}
                          {a.unlocked ? (
                            <span className="ach-check" title="Unlocked">
                              {' '}
                              ✓
                            </span>
                          ) : null}
                        </div>

                        <div className="ach-card-desc">
                          {a.description || 'No description'}
                        </div>

                        {hiddenLocked ? (
                          <div className="ach-hidden-label">
                            Hidden achievement — unlock to reveal.
                          </div>
                        ) : a.unlocked ? (
                          <div className="ach-card-progress">
                            <div className="ach-progress-label">
                              <span>Completed</span>
                              <span>100%</span>
                            </div>
                            <div className="ach-progress-track">
                              <div
                                className="ach-progress-fill"
                                style={{ width: '100%' }}
                              />
                            </div>
                          </div>
                        ) : a.progress !== null ? (
                          <div className="ach-card-progress">
                            <div className="ach-progress-label">
                              <span>
                                Progress: {a.progress} / {a.target}
                              </span>
                              <span>{pct}%</span>
                            </div>
                            <div className="ach-progress-track">
                              <div
                                className="ach-progress-fill"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        ) : null}

                        {a.reward_coins > 0 ||
                        a.reward_badge ||
                        a.reward_title ? (
                          <div className="ach-rewards-mini">
                            {a.reward_coins > 0 ? (
                              <span className="ach-reward-chip">
                                🪙 {a.reward_coins} coins
                              </span>
                            ) : null}
                            {a.reward_badge ? (
                              <span className="ach-reward-chip">
                                Badge: {a.reward_badge}
                              </span>
                            ) : null}
                            {a.reward_title ? (
                              <span className="ach-reward-chip">
                                Title: {a.reward_title}
                              </span>
                            ) : null}
                          </div>
                        ) : null}

                        <div className="ach-card-footer">
                          {a.unlocked ? (
                            <span className="ach-unlocked-date">
                              Unlocked {formatDate(a.unlocked_at)}
                            </span>
                          ) : (
                            <span className="ach-locked-label">
                              🔒 Locked
                            </span>
                          )}
                          <span>{a.category}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Detail modal via portal so transformed dashboard children don't affect fixed positioning */}
      {selected
        ? createPortal(
            <div
              className="ach-modal-backdrop"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) closeDetail();
              }}
            >
              <div
                className="ach-modal"
                style={modalStyle}
                role="dialog"
                aria-modal="true"
                aria-label={selected.name}
              >
                <div className="ach-modal-header">
                  <div className="ach-modal-title-wrap">
                    <span
                      className={`ach-tier-badge ach-tier-badge--${selected.tier}`}
                    >
                      {TIER_META[selected.tier].label}
                    </span>
                    <h3 className="ach-modal-title">{selected.name}</h3>
                    <span className="ach-modal-series">
                      {seriesDisplayName(selected.series)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ach-modal-close"
                    onClick={closeDetail}
                    aria-label="Close"
                  >
                    ×
                  </button>
                </div>

                <div className="ach-modal-body">
                  <div className="ach-modal-hero">
                    <div className="ach-modal-medal">
                      <span className="ach-modal-medal-tier">
                        {TIER_META[selected.tier].label}
                      </span>
                      <span className="ach-modal-medal-points">
                        +{selected.points}
                      </span>
                      <span className="ach-modal-medal-tier">pts</span>
                    </div>
                    <p className="ach-modal-desc">
                      {selected.is_hidden && !selected.unlocked
                        ? 'Hidden achievement — unlock it to reveal the details.'
                        : selected.description || 'No description.'}
                    </p>
                  </div>

                  {selected.is_hidden && !selected.unlocked ? null : selected.unlocked ? (
                    <div className="ach-modal-progress">
                      <div className="ach-modal-progress-head">
                        <span>Status</span>
                        <strong style={{ color: '#16a34a' }}>Unlocked</strong>
                      </div>
                      <span className="dashboard-muted" style={{ fontSize: '.78rem' }}>
                        Unlocked on {formatDate(selected.unlocked_at)}
                      </span>
                    </div>
                  ) : (
                    <div className="ach-modal-progress">
                      <div className="ach-modal-progress-head">
                        <span>Progress</span>
                        <strong>
                          {selected.progress !== null
                            ? `${selected.progress} / ${selected.target}`
                            : `0 / ${selected.target}`}
                        </strong>
                      </div>
                      <div className="ach-progress-track">
                        <div
                          className="ach-progress-fill"
                          style={{ width: `${progressPercent(selected)}%` }}
                        />
                      </div>
                      <span className="dashboard-muted" style={{ fontSize: '.72rem' }}>
                        {progressPercent(selected)}% complete
                      </span>
                    </div>
                  )}

                  <div className="ach-modal-meta-grid">
                    <div className="ach-meta-item">
                      <span className="ach-meta-label">Tier</span>
                      <span className="ach-meta-value">
                        {TIER_META[selected.tier].label}
                      </span>
                    </div>
                    <div className="ach-meta-item">
                      <span className="ach-meta-label">Category</span>
                      <span className="ach-meta-value">{selected.category}</span>
                    </div>
                    <div className="ach-meta-item">
                      <span className="ach-meta-label">Target</span>
                      <span className="ach-meta-value">{selected.target}</span>
                    </div>
                    <div className="ach-meta-item">
                      <span className="ach-meta-label">Points</span>
                      <span className="ach-meta-value">+{selected.points}</span>
                    </div>
                    <div className="ach-meta-item">
                      <span className="ach-meta-label">Reward Coins</span>
                      <span className="ach-meta-value">
                        {selected.reward_coins > 0
                          ? selected.reward_coins.toLocaleString()
                          : '—'}
                      </span>
                    </div>
                    <div className="ach-meta-item">
                      <span className="ach-meta-label">Reward Badge / Title</span>
                      <span className="ach-meta-value">
                        {selected.reward_badge || selected.reward_title
                          ? [selected.reward_badge, selected.reward_title]
                              .filter(Boolean)
                              .join(' · ')
                          : '—'}
                      </span>
                    </div>
                  </div>

                  {selected.unlocked && detail?.series_achievements ? (
                    <div className="ach-sibling-section">
                      <h4>Series achievements</h4>
                      <div className="ach-sibling-list">
                        {detail.series_achievements
                          .filter((s) => s.slug !== selected.slug)
                          .map((s) => (
                            <button
                              key={s.slug}
                              type="button"
                              className="ach-sibling-item"
                              onClick={() => openDetail(s)}
                            >
                              <span
                                className={`ach-tier-badge ach-tier-badge--${s.tier}`}
                              >
                                {TIER_META[s.tier].label}
                              </span>
                              <span className="ach-sibling-name">
                                {s.is_hidden && !s.unlocked ? '???' : s.name}
                              </span>
                              <span
                                className={`ach-sibling-status${
                                  s.unlocked ? ' is-unlocked' : ''
                                }`}
                              >
                                {s.unlocked ? 'Unlocked' : `${s.progress ?? 0}/${s.target}`}
                              </span>
                            </button>
                          ))}
                      </div>
                    </div>
                  ) : detailError ? (
                    <div className="dashboard-muted">{detailError}</div>
                  ) : null}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}