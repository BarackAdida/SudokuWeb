import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../components/dashboard/StatCard';
import {
  fetchClassicDaily,
  fetchClassicDistribution,
  fetchClassicStats,
  fetchClassicSummary,
  fetchPersonalBests,
  fetchRecentScores,
  fetchStreakStatus,
} from '../api/stats';
import type {
  ClassicDailyResponse,
  ClassicDistributionResponse,
  ClassicStatsSummary,
  DifficultyBreakdown,
  ModeStats,
  PersonalBestEntry,
  PersonalBestsResponse,
  RecentScore,
  RecentScoresResponse,
  StreakStatus,
} from '../types/stats';
import '../styles/dashboard.css';

const DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'] as const;

type TrendMetric =
  | 'total_score'
  | 'average_score'
  | 'games'
  | 'average_elapsed_seconds'
  | 'mistakes'
  | 'hints_used';

const TREND_METRICS: { key: TrendMetric; label: string }[] = [
  { key: 'total_score', label: 'Total Score' },
  { key: 'average_score', label: 'Avg Score' },
  { key: 'games', label: 'Games' },
  { key: 'average_elapsed_seconds', label: 'Avg Time' },
  { key: 'mistakes', label: 'Mistakes' },
  { key: 'hints_used', label: 'Hints' },
];

function formatSeconds(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0s';
  const s = Math.round(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

function formatMs(ms: number): string {
  return formatSeconds(Math.round(ms / 1000));
}

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function capitaliseDifficulty(d: string): string {
  return d.charAt(0).toUpperCase() + d.slice(1);
}

function personalBestMs(
  entry: PersonalBestEntry | null | undefined,
): number | null {
  if (!entry) return null;
  if (typeof entry.elapsed_ms === 'number') return entry.elapsed_ms;
  if (typeof entry.elapsed_seconds === 'number') {
    return entry.elapsed_seconds * 1000;
  }
  return null;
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

function StreakCalendar({
  month,
  activeDates,
}: {
  month: string;
  activeDates: string[];
}) {
  const [year, monthNum] = month.split('-').map(Number);
  if (!year || !monthNum) return null;

  const firstDay = new Date(year, monthNum - 1, 1);
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const startWeekday = firstDay.getDay();
  const activeSet = new Set(activeDates);

  const cells: (number | null)[] = [];
  for (let i = 0; i < startWeekday; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  const monthLabel = firstDay.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div>
      <div
        style={{
          fontSize: '0.82rem',
          fontWeight: 700,
          marginBottom: '0.4rem',
        }}
      >
        {monthLabel}
      </div>
      <div className="dashboard-calendar">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <div key={d} className="dashboard-calendar-header">
            {d}
          </div>
        ))}
        {cells.map((day, idx) => {
          if (day === null) {
            return (
              <div
                key={`empty-${idx}`}
                className="dashboard-calendar-day is-empty"
              />
            );
          }
          const iso = `${year}-${String(monthNum).padStart(2, '0')}-${String(
            day,
          ).padStart(2, '0')}`;
          const isActive = activeSet.has(iso);
          return (
            <div
              key={iso}
              className={`dashboard-calendar-day${
                isActive ? ' is-active' : ''
              }`}
            >
              {day}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ClassicStatsPage() {
  const [stats, setStats] = useState<ModeStats | null>(null);
  const [summary, setSummary] = useState<ClassicStatsSummary | null>(null);
  const [recent, setRecent] = useState<RecentScoresResponse | null>(null);
  const [personalBests, setPersonalBests] =
    useState<PersonalBestsResponse | null>(null);
  const [streak, setStreak] = useState<StreakStatus | null>(null);
  const [daily, setDaily] = useState<ClassicDailyResponse | null>(null);
  const [distribution, setDistribution] =
    useState<ClassicDistributionResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [days, setDays] = useState(90);
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('total_score');
  const [distDifficulty, setDistDifficulty] = useState<string>('all');
  const [tableDifficulty, setTableDifficulty] = useState<string>('all');

  // Derived loading flags — avoids calling setState synchronously in effects.
  const dailyLoading = daily?.days !== days;
  const distLoading = distribution?.difficulty !== distDifficulty;

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchClassicStats(),
      fetchClassicSummary().catch(() => null),
      fetchRecentScores().catch(() => null),
      fetchPersonalBests().catch(() => null),
      fetchStreakStatus().catch(() => null),
    ])
      .then(([s, sum, rec, pb, str]) => {
        if (cancelled) return;
        setStats(s);
        setSummary(sum);
        setRecent(rec);
        setPersonalBests(pb);
        setStreak(str);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message || 'Failed to load classic stats');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchClassicDaily(days)
      .then((res) => {
        if (!cancelled) setDaily(res);
      })
      .catch(() => {
        if (!cancelled) setDaily(null);
      });
    return () => {
      cancelled = true;
    };
  }, [days]);

  useEffect(() => {
    let cancelled = false;
    fetchClassicDistribution(distDifficulty)
      .then((res) => {
        if (!cancelled) setDistribution(res);
      })
      .catch(() => {
        if (!cancelled) setDistribution(null);
      });
    return () => {
      cancelled = true;
    };
  }, [distDifficulty]);

  const difficultyData = useMemo(() => {
    const levels: DifficultyBreakdown[] = stats?.by_level ?? [];
    return levels.map((d) => ({
      difficulty: capitaliseDifficulty(d.difficulty),
      best: d.best_score,
      total: d.total_score,
      average: Number(d.average_score.toFixed(1)),
      played: d.played,
      finished: d.finished,
      unfinished: Math.max(0, d.played - d.finished),
    }));
  }, [stats]);

  const trendData = useMemo(() => {
    const buckets = daily?.buckets ?? [];
    return buckets.map((b) => ({
      label: formatShortDate(b.date),
      date: b.date,
      total_score: b.total_score,
      average_score: b.average_score,
      games: b.games,
      daily_games: b.daily_games,
      average_elapsed_seconds: b.average_elapsed_seconds,
      mistakes: b.mistakes,
      hints_used: b.hints_used,
    }));
  }, [daily]);

  const distributionData = useMemo(() => {
    const buckets = distribution?.buckets ?? [];
    return buckets.map((b) => ({
      range: b.min === b.max ? `${b.min}+` : `${b.min}-${b.max}`,
      count: b.count,
    }));
  }, [distribution]);

  const filteredRecent = useMemo(() => {
    const rows: RecentScore[] = recent?.recent ?? [];
    if (tableDifficulty === 'all') return rows;
    return rows.filter((r) => r.difficulty === tableDifficulty);
  }, [recent, tableDifficulty]);

  const personalBestItems = useMemo(() => {
    const map = personalBests?.personal_bests ?? {};
    return DIFFICULTIES.map((difficulty) => ({
      difficulty,
      entry: map[`classic_${difficulty}`] ?? null,
    }));
  }, [personalBests]);

  const activeDates = useMemo(() => {
    const raw = streak?.activity_dates ?? [];
    return raw
      .map((item) => (typeof item === 'string' ? item : item.date))
      .filter(Boolean);
  }, [streak]);

  if (loading) {
    return (
      <div className="dashboard-loading">Loading your Classic Sudoku stats…</div>
    );
  }

  if (error) {
    return <div className="dashboard-error">{error}</div>;
  }

  if (!stats) return null;

  const totalScore = summary?.total_score ?? stats.total_score;
  const bestScore = summary?.best_score ?? stats.best_score;
  const averageScore = summary?.average_score ?? stats.average_score;
  const gamesPlayed = summary?.games_played ?? stats.total_played;
  const gamesFinished = summary?.games_finished ?? stats.total_finished;
  const completionRate = summary
    ? summary.completion_rate
    : stats.total_played > 0
      ? stats.total_finished / stats.total_played
      : 0;

  const trendMetricLabel =
    TREND_METRICS.find((m) => m.key === trendMetric)?.label ?? 'Total Score';

  return (
    <div className="dashboard-page">
      <div className="dashboard-toolbar">
        <h1 className="dashboard-page-title">Classic Sudoku Stats</h1>
        <span className="dashboard-muted">
          {gamesFinished.toLocaleString()} finished games recorded
        </span>
      </div>

      <div className="dashboard-kpi-grid">
        <StatCard
          label="Total Score"
          value={totalScore.toLocaleString()}
          hint="All Classic games"
          accent="info"
        />
        <StatCard
          label="Best Score"
          value={bestScore}
          hint="Single best solve"
          accent="success"
        />
        <StatCard
          label="Average Score"
          value={Number(averageScore || 0).toFixed(1)}
          hint="Per scored game"
        />
        <StatCard
          label="Games Played"
          value={gamesPlayed.toLocaleString()}
          hint={`${gamesFinished.toLocaleString()} finished`}
        />
        <StatCard
          label="Completion Rate"
          value={`${Math.round(completionRate * 100)}%`}
          hint="Finished / started"
          accent="success"
        />
        <StatCard
          label="Total Solve Time"
          value={summary ? formatSeconds(summary.total_time_seconds) : '—'}
          hint="Across scored games"
        />
        <StatCard
          label="Avg Solve Time"
          value={summary ? formatSeconds(summary.average_time_seconds) : '—'}
          hint="Per game"
        />
        <StatCard
          label="Avg Mistakes / Hints"
          value={
            summary
              ? `${summary.average_mistakes} / ${summary.average_hints}`
              : '—'
          }
          hint="Per game"
          accent="warn"
        />
      </div>

      {summary ? (
        <div className="dashboard-chart-card">
          <h2>Daily Challenge vs Free Play</h2>
          <div className="dashboard-split-grid">
            <div className="dashboard-split-box">
              <h3>Daily Challenge</h3>
              <div className="big">
                {summary.daily.games.toLocaleString()} games
              </div>
              <div className="dashboard-muted">
                Total score {summary.daily.total_score.toLocaleString()} · Best{' '}
                {summary.daily.best_score}
              </div>
            </div>
            <div className="dashboard-split-box">
              <h3>Free Play</h3>
              <div className="big">
                {summary.free_play.games.toLocaleString()} games
              </div>
              <div className="dashboard-muted">
                Total score {summary.free_play.total_score.toLocaleString()} ·
                Best {summary.free_play.best_score}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="dashboard-chart-card">
        <h2>Difficulty Breakdown</h2>
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Difficulty</th>
                <th>Played</th>
                <th>Finished</th>
                <th>Completion</th>
                <th>Total Score</th>
                <th>Best</th>
                <th>Average</th>
              </tr>
            </thead>
            <tbody>
              {stats.by_level.map((row) => {
                const completion =
                  row.played > 0
                    ? Math.round((row.finished / row.played) * 100)
                    : 0;
                return (
                  <tr key={row.difficulty}>
                    <td>
                      <span
                        className={`dashboard-badge dashboard-badge--${row.difficulty}`}
                      >
                        {capitaliseDifficulty(row.difficulty)}
                      </span>
                    </td>
                    <td>{row.played.toLocaleString()}</td>
                    <td>{row.finished.toLocaleString()}</td>
                    <td>{completion}%</td>
                    <td>
                      <strong>{row.total_score.toLocaleString()}</strong>
                    </td>
                    <td>{row.best_score}</td>
                    <td>{Number(row.average_score || 0).toFixed(1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="dashboard-mode-grid">
        <div className="dashboard-chart-card">
          <h2>Best Score by Difficulty</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={difficultyData}
              margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="difficulty"
                stroke="var(--text-3)"
                fontSize={12}
              />
              <YAxis stroke="var(--text-3)" fontSize={12} />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey="best"
                name="Best score"
                fill="var(--btn-bg)"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="dashboard-chart-card">
          <h2>Played vs Finished by Difficulty</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={difficultyData}
              margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="difficulty"
                stroke="var(--text-3)"
                fontSize={12}
              />
              <YAxis stroke="var(--text-3)" fontSize={12} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="finished"
                name="Finished"
                stackId="games"
                fill="#16a34a"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="unfinished"
                name="Unfinished"
                stackId="games"
                fill="#e4e4e7"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="dashboard-chart-card">
        <div className="dashboard-toolbar">
          <h2>{trendMetricLabel} Trend</h2>
          <div className="dashboard-pill-group">
            {[30, 90, 365].map((d) => (
              <button
                key={d}
                type="button"
                className={`dashboard-pill${days === d ? ' is-active' : ''}`}
                onClick={() => setDays(d)}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        <div
          className="dashboard-pill-group"
          style={{ marginBottom: '0.75rem', flexWrap: 'wrap' }}
        >
          {TREND_METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              className={`dashboard-pill${
                trendMetric === m.key ? ' is-active' : ''
              }`}
              onClick={() => setTrendMetric(m.key)}
            >
              {m.label}
            </button>
          ))}
        </div>

        {dailyLoading ? (
          <div className="dashboard-muted">Loading daily trend…</div>
        ) : trendData.length === 0 ? (
          <div className="dashboard-muted">No daily data yet.</div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart
              data={trendData}
              margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
            >
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#18181b" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#18181b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="label"
                stroke="var(--text-3)"
                fontSize={11}
                minTickGap={20}
              />
              <YAxis stroke="var(--text-3)" fontSize={12} />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey={trendMetric}
                name={trendMetricLabel}
                stroke="#18181b"
                strokeWidth={2}
                fill="url(#trendFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="dashboard-mode-grid">
        <div className="dashboard-chart-card">
          <h2>Daily Mistakes &amp; Hints</h2>
          {trendData.length === 0 ? (
            <div className="dashboard-muted">No daily data yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart
                data={trendData}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="label"
                  stroke="var(--text-3)"
                  fontSize={11}
                  minTickGap={20}
                />
                <YAxis stroke="var(--text-3)" fontSize={12} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="mistakes"
                  name="Mistakes"
                  stroke="#dc2626"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="hints_used"
                  name="Hints used"
                  stroke="#d97706"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="dashboard-chart-card">
          <div className="dashboard-toolbar">
            <h2>Score Distribution</h2>
            <select
              className="dashboard-select"
              value={distDifficulty}
              onChange={(e) => setDistDifficulty(e.target.value)}
            >
              <option value="all">All difficulties</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {capitaliseDifficulty(d)}
                </option>
              ))}
            </select>
          </div>

          {distLoading ? (
            <div className="dashboard-muted">Loading distribution…</div>
          ) : distributionData.length === 0 ? (
            <div className="dashboard-muted">No score data yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={distributionData}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="range"
                  stroke="var(--text-3)"
                  fontSize={10}
                  interval={0}
                  angle={-35}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  stroke="var(--text-3)"
                  fontSize={12}
                  allowDecimals={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar
                  dataKey="count"
                  name="Games"
                  fill="#0284c7"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="dashboard-chart-card">
        <h2>Classic Personal Bests</h2>
        <div className="dashboard-pb-grid">
          {personalBestItems.map(({ difficulty, entry }) => {
            const ms = personalBestMs(entry);
            return (
              <div key={difficulty} className="dashboard-pb-card">
                <span
                  className={`dashboard-badge dashboard-badge--${difficulty}`}
                >
                  {capitaliseDifficulty(difficulty)}
                </span>
                <div className="dashboard-pb-time">
                  {ms !== null ? formatMs(ms) : '—'}
                </div>
                <span className="dashboard-muted">
                  {ms !== null ? 'Best time' : 'No personal best yet'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="dashboard-chart-card">
        <h2>Streak &amp; Monthly Activity</h2>
        <div className="dashboard-streak-layout">
          <div>
            <div className="dashboard-streak-stats">
              <div className="dashboard-split-box">
                <h3>Current streak</h3>
                <div className="big">{streak?.current_streak ?? 0} days</div>
              </div>
              <div className="dashboard-split-box">
                <h3>Longest streak</h3>
                <div className="big">{streak?.longest_streak ?? 0} days</div>
              </div>
              <div className="dashboard-split-box">
                <h3>Active days this month</h3>
                <div className="big">{activeDates.length}</div>
              </div>
            </div>
            <p className="dashboard-muted" style={{ marginTop: '0.75rem' }}>
              Last played:{' '}
              {streak?.last_played_date
                ? formatShortDate(streak.last_played_date)
                : '—'}
            </p>
          </div>

          {streak?.calendar_month ? (
            <StreakCalendar
              month={streak.calendar_month}
              activeDates={activeDates}
            />
          ) : null}
        </div>
      </div>

      <div className="dashboard-chart-card">
        <div className="dashboard-toolbar">
          <h2>Recent Classic Games</h2>
          <select
            className="dashboard-select"
            value={tableDifficulty}
            onChange={(e) => setTableDifficulty(e.target.value)}
          >
            <option value="all">All difficulties</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {capitaliseDifficulty(d)}
              </option>
            ))}
          </select>
        </div>

        {filteredRecent.length === 0 ? (
          <div className="dashboard-muted">No recent games to show.</div>
        ) : (
          <div className="dashboard-table-wrap">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Difficulty</th>
                  <th>Mode</th>
                  <th>Score</th>
                  <th>Time</th>
                  <th>Mistakes</th>
                  <th>Hints</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecent.map((game) => (
                  <tr key={game.id}>
                    <td>{formatDateTime(game.created_at)}</td>
                    <td>
                      <span
                        className={`dashboard-badge dashboard-badge--${game.difficulty}`}
                      >
                        {capitaliseDifficulty(game.difficulty)}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`dashboard-badge ${
                          game.is_daily
                            ? 'dashboard-badge--daily'
                            : 'dashboard-badge--free'
                        }`}
                      >
                        {game.is_daily ? 'Daily' : 'Free play'}
                      </span>
                    </td>
                    <td>
                      <strong>{game.score}</strong>
                    </td>
                    <td>{formatSeconds(game.elapsed_seconds)}</td>
                    <td>{game.mistakes}</td>
                    <td>{game.hints_used}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}