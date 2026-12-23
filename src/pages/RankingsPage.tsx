import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import {
  fetchDailyRankings,
  fetchKillerRankings,
  fetchRankings,
} from '../api/stats';
import type { RankingsResponse, RankingEntry } from '../types/stats';

type Mode = 'classic' | 'daily' | 'killer';
type Scope = 'global' | 'country';
type SortKey = 'total_score' | 'best_score' | 'games';
type Period = 'today' | 'all_time';
type DifficultyFilter = 'all' | 'easy' | 'medium' | 'hard' | 'expert';

const DIFFICULTY_OPTIONS: DifficultyFilter[] = [
  'all',
  'easy',
  'medium',
  'hard',
  'expert',
];

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'total_score', label: 'Total Score' },
  { key: 'best_score', label: 'Best Score' },
  { key: 'games', label: 'Games' },
];

const LIMIT_OPTIONS = [25, 50, 100, 250, 500];

const COUNTRIES: { code: string; name: string }[] = [
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'KE', name: 'Kenya' },
  { code: 'IN', name: 'India' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'BR', name: 'Brazil' },
  { code: 'MX', name: 'Mexico' },
  { code: 'ES', name: 'Spain' },
  { code: 'IT', name: 'Italy' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'SE', name: 'Sweden' },
  { code: 'NO', name: 'Norway' },
  { code: 'DK', name: 'Denmark' },
  { code: 'FI', name: 'Finland' },
  { code: 'PL', name: 'Poland' },
  { code: 'PT', name: 'Portugal' },
  { code: 'IE', name: 'Ireland' },
  { code: 'JP', name: 'Japan' },
  { code: 'KR', name: 'South Korea' },
  { code: 'CN', name: 'China' },
  { code: 'HK', name: 'Hong Kong' },
  { code: 'SG', name: 'Singapore' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'PH', name: 'Philippines' },
  { code: 'TH', name: 'Thailand' },
  { code: 'VN', name: 'Vietnam' },
  { code: 'PK', name: 'Pakistan' },
  { code: 'BD', name: 'Bangladesh' },
  { code: 'AE', name: 'UAE' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'EG', name: 'Egypt' },
  { code: 'TR', name: 'Turkey' },
  { code: 'RU', name: 'Russia' },
  { code: 'UA', name: 'Ukraine' },
  { code: 'AR', name: 'Argentina' },
  { code: 'CL', name: 'Chile' },
  { code: 'CO', name: 'Colombia' },
  { code: 'PE', name: 'Peru' },
  { code: 'NZ', name: 'New Zealand' },
];

function countryFlag(code: string | null | undefined): string {
  if (!code || code.length !== 2) return '🌐';
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return '🌐';
  return upper.replace(/./g, (c) =>
    String.fromCodePoint(127397 + c.charCodeAt(0)),
  );
}

function countryName(code: string | null | undefined): string {
  if (!code) return 'Unknown';
  const found = COUNTRIES.find((c) => c.code === code.toUpperCase());
  return found ? found.name : code.toUpperCase();
}

function capitalise(d: string): string {
  return d.charAt(0).toUpperCase() + d.slice(1);
}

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

function Avatar({
  entry,
  size = 'sm',
}: {
  entry: RankingEntry;
  size?: 'sm' | 'lg';
}) {
  const initial = entry.username ? entry.username.charAt(0).toUpperCase() : '?';
  const cls = `rankings-avatar${size === 'lg' ? ' rankings-avatar--lg' : ''}`;

  if (entry.avatar_source === 'custom' && entry.avatar_url) {
    return (
      <span className={cls}>
        <img src={entry.avatar_url} alt={entry.username} />
      </span>
    );
  }

  const bg = PRESET_GRADIENTS[presetIndex(entry.avatar_preset)];
  return (
    <span className={cls} style={{ background: bg }}>
      {initial}
    </span>
  );
}

function rankSummaryLabel(entry: RankingEntry): string | null {
  if (entry.is_bot) return null;
  const rs = entry.rank_summary;
  if (!rs) return null;
  if (typeof rs === 'string') return rs;
  if (typeof rs === 'number') return String(rs);
  const candidate =
    (rs.label as string | undefined) ||
    (rs.name as string | undefined) ||
    (rs.title as string | undefined) ||
    (rs.tier as string | undefined);
  return candidate ? String(candidate) : null;
}

export default function RankingsPage() {
  const { user } = useAuth();
  const currentUserId = user?.user_id ?? null;

  const [mode, setMode] = useState<Mode>('classic');
  const [scope, setScope] = useState<Scope>('global');
  const [country, setCountry] = useState<string>('KE');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [sort, setSort] = useState<SortKey>('total_score');
  const [period, setPeriod] = useState<Period>('today');
  const [limit, setLimit] = useState<number>(100);

  const [data, setData] = useState<RankingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const queryKey = `${mode}|${scope}|${country}|${difficulty}|${sort}|${period}|${limit}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const isLoading = loading || loadedKey !== queryKey;

  useEffect(() => {
    let cancelled = false;

    if (scope === 'country' && !country) {
      return;
    }

    const run = async () => {
      try {
        let res: RankingsResponse;

        if (mode === 'daily') {
          res = await fetchDailyRankings({
            scope,
            country: scope === 'country' ? country : undefined,
            sort,
            limit,
            period,
          });
        } else if (mode === 'killer') {
          res = await fetchKillerRankings({
            scope,
            country: scope === 'country' ? country : undefined,
            difficulty,
            sort,
            limit,
          });
        } else {
          res = await fetchRankings({
            scope,
            country: scope === 'country' ? country : undefined,
            difficulty,
            sort,
            limit,
          });
        }

        if (cancelled) return;
        setData(res);
        setError(null);
        setLoadedKey(queryKey);
      } catch (err: unknown) {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Failed to load rankings';
        setError(message);
        setLoadedKey(queryKey);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [mode, scope, country, difficulty, sort, period, limit, queryKey]);

  const entries = useMemo<RankingEntry[]>(() => data?.rankings ?? [], [data]);

  const topThree = useMemo(() => entries.slice(0, 3), [entries]);
  const restEntries = useMemo(() => entries.slice(3), [entries]);

  const meFromList = useMemo(() => {
    if (!currentUserId) return null;
    return entries.find((e) => !e.is_bot && e.user_id === currentUserId) ?? null;
  }, [entries, currentUserId]);

  const myEntry = data?.me ?? meFromList;

  const isDaily = mode === 'daily';
  const effectiveMetric =
    data?.metric ?? (period === 'today' ? 'best_score' : 'total_score');

  const handleModeChange = (next: Mode) => {
    setMode(next);
    if (next === 'daily') {
      setDifficulty('all');
    }
  };

  if (isLoading && !data) {
    return <div className="dashboard-loading">Loading rankings…</div>;
  }

  if (error && !data) {
    return <div className="dashboard-error">{error}</div>;
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-toolbar">
        <h1 className="dashboard-page-title">Rankings</h1>
        <span className="dashboard-muted">
          {entries.length.toLocaleString()} players shown
          {scope === 'country' && country
            ? ` · ${countryName(country)}`
            : ' · Global'}
        </span>
      </div>

      <div className="dashboard-chart-card rankings-filter-card">
        <div className="rankings-mode-row">
          <div className="dashboard-pill-group">
            {(
              [
                { key: 'classic', label: 'Classic Sudoku' },
                { key: 'daily', label: 'Classic Daily' },
                { key: 'killer', label: 'Killer Sudoku' },
              ] as { key: Mode; label: string }[]
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                className={`dashboard-pill${mode === t.key ? ' is-active' : ''}`}
                onClick={() => handleModeChange(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="dashboard-pill-group">
            <button
              type="button"
              className={`dashboard-pill${scope === 'global' ? ' is-active' : ''}`}
              onClick={() => setScope('global')}
            >
              Global
            </button>
            <button
              type="button"
              className={`dashboard-pill${scope === 'country' ? ' is-active' : ''}`}
              onClick={() => setScope('country')}
            >
              Country
            </button>
          </div>
        </div>

        <div className="rankings-filters">
          {scope === 'country' ? (
            <label className="rankings-filter">
              <span>Country</span>
              <select
                className="dashboard-select"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              >
                <option value="">Select country</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {countryFlag(c.code)} {c.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {isDaily ? (
            <label className="rankings-filter">
              <span>Period</span>
              <div className="dashboard-pill-group">
                <button
                  type="button"
                  className={`dashboard-pill${period === 'today' ? ' is-active' : ''}`}
                  onClick={() => setPeriod('today')}
                >
                  Today
                </button>
                <button
                  type="button"
                  className={`dashboard-pill${period === 'all_time' ? ' is-active' : ''}`}
                  onClick={() => setPeriod('all_time')}
                >
                  All-time
                </button>
              </div>
            </label>
          ) : (
            <>
              <label className="rankings-filter">
                <span>Difficulty</span>
                <select
                  className="dashboard-select"
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as DifficultyFilter)
                  }
                >
                  {DIFFICULTY_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d === 'all' ? 'All difficulties' : capitalise(d)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="rankings-filter">
                <span>Sort by</span>
                <div className="dashboard-pill-group">
                  {SORT_OPTIONS.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      className={`dashboard-pill${sort === s.key ? ' is-active' : ''}`}
                      onClick={() => setSort(s.key)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </label>
            </>
          )}

          <label className="rankings-filter">
            <span>Show</span>
            <select
              className="dashboard-select"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
            >
              {LIMIT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  Top {n}
                </option>
              ))}
            </select>
          </label>
        </div>

        {isDaily ? (
          <p className="dashboard-muted" style={{ marginTop: '0.65rem' }}>
            Daily rankings are ordered by{' '}
            <strong>
              {effectiveMetric === 'best_score' ? 'best score' : 'total score'}
            </strong>
            {period === 'today'
              ? ' for today’s puzzle.'
              : ' across all daily puzzles.'}
          </p>
        ) : null}
      </div>

      {myEntry ? (
        <div className="dashboard-chart-card rankings-me-card">
          <div className="rankings-me-row">
            <div className="rankings-me-left">
              <span className="rankings-me-label">Your ranking position</span>
              <div className="rankings-me-rank">#{myEntry.rank}</div>
            </div>
            <div className="rankings-me-player">
              <Avatar entry={myEntry} />
              <div>
                <div className="rankings-me-name">{myEntry.username}</div>
                <div className="dashboard-muted">
                  {countryFlag(myEntry.country)} {countryName(myEntry.country)}
                </div>
              </div>
            </div>
            <div className="rankings-me-stats">
              <div>
                <span>Total</span>
                <strong>{myEntry.total_score.toLocaleString()}</strong>
              </div>
              <div>
                <span>Best</span>
                <strong>{myEntry.best_score}</strong>
              </div>
              <div>
                <span>Games</span>
                <strong>{myEntry.games_finished}</strong>
              </div>
            </div>
          </div>
        </div>
      ) : user ? (
        <div className="dashboard-chart-card rankings-me-card">
          <div className="rankings-me-row">
            <div className="rankings-me-left">
              <span className="rankings-me-label">Your ranking position</span>
              <div className="rankings-me-rank">—</div>
            </div>
            <div className="dashboard-muted">
              You are not ranked in this filter yet. Play a game to appear on the
              leaderboard.
            </div>
          </div>
        </div>
      ) : null}

      {topThree.length > 0 ? (
        <div className={`rankings-podium rankings-podium--${topThree.length}`}>
          {topThree.map((entry) => (
            <div
              key={`${entry.is_bot ? 'bot' : 'user'}-${entry.user_id ?? entry.username}`}
              className={`rankings-podium-card rankings-podium-card--${entry.rank}`}
            >
              <div className="rankings-podium-rank">#{entry.rank}</div>
              <Avatar entry={entry} size="lg" />
              <div className="rankings-podium-name">{entry.username}</div>
              <div className="rankings-podium-country">
                {countryFlag(entry.country)} {entry.country || '—'}
              </div>
              <div className="rankings-podium-score">
                {entry.total_score.toLocaleString()}
              </div>
              <div className="rankings-podium-sub">
                Best {entry.best_score} · {entry.games_finished} games
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="dashboard-chart-card">
        <h2>Leaderboard</h2>
        {entries.length === 0 ? (
          <div className="dashboard-muted">No rankings yet for this filter.</div>
        ) : (
          <div className="dashboard-table-wrap">
            <table className="dashboard-table rankings-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>Country</th>
                  <th>Total Score</th>
                  <th>Best Score</th>
                  <th>Games</th>
                  {!isDaily ? <th>Difficulty</th> : null}
                </tr>
              </thead>
              <tbody>
                {(topThree.length > 0 ? restEntries : entries).map((entry) => {
                  const isMe =
                    !entry.is_bot &&
                    currentUserId !== null &&
                    entry.user_id === currentUserId;
                  const tier = rankSummaryLabel(entry);

                  return (
                    <tr
                      key={`${entry.is_bot ? 'bot' : 'user'}-${
                        entry.user_id ?? entry.username
                      }`}
                      className={isMe ? 'rankings-row-me' : undefined}
                    >
                      <td>
                        <span className="rankings-rank-num">#{entry.rank}</span>
                      </td>
                      <td>
                        <div className="rankings-player-cell">
                          <Avatar entry={entry} />
                          <div>
                            <div className="rankings-player-name">
                              {entry.username}
                              {isMe ? (
                                <span className="rankings-you-badge">YOU</span>
                              ) : null}
                              {entry.is_pro ? (
                                <span className="rankings-pro-badge">PRO</span>
                              ) : null}
                            </div>
                            {tier ? (
                              <div className="rankings-tier">{tier}</div>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="rankings-country-cell">
                          {countryFlag(entry.country)}{' '}
                          {entry.country || '—'}
                        </span>
                      </td>
                      <td>
                        <strong>{entry.total_score.toLocaleString()}</strong>
                      </td>
                      <td>{entry.best_score}</td>
                      <td>{entry.games_finished}</td>
                      {!isDaily ? (
                        <td>
                          {difficulty === 'all' ? (
                            <span className="dashboard-muted">All</span>
                          ) : (
                            <span
                              className={`dashboard-badge dashboard-badge--${difficulty}`}
                            >
                              {capitalise(difficulty)}
                            </span>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}