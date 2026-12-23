import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import {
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
  fetchStreakActivity,
  fetchStreakStatus,
  recoverStreak,
} from '../api/stats';
import type {
  StreakActivityItem,
  StreakActivityRangeResponse,
  StreakStatus,
} from '../types/stats';

const MILESTONES: { days: number; name: string }[] = [
  { days: 3, name: 'Getting started' },
  { days: 7, name: 'One week' },
  { days: 14, name: 'Two weeks' },
  { days: 30, name: 'One month' },
  { days: 60, name: 'Two months' },
  { days: 100, name: 'Century' },
  { days: 180, name: 'Half year' },
  { days: 365, name: 'One year' },
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// const WEEKDAY_LONG = [
//   'Sunday',
//   'Monday',
//   'Tuesday',
//   'Wednesday',
//   'Thursday',
//   'Friday',
//   'Saturday',
// ];

interface HeatCell {
  date: string;
  source: 'played' | 'freeze' | 'recovery' | null;
  isToday: boolean;
  isFuture: boolean;
}

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseISODate(iso: string): Date {
  return new Date(`${iso}T00:00:00`);
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = parseISODate(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatLongDate(iso: string): string {
  const d = parseISODate(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function sourceLabel(source: string | null): string {
  if (source === 'played') return 'Played';
  if (source === 'freeze') return 'Freeze used';
  if (source === 'recovery') return 'Recovered';
  return 'No activity';
}

function normaliseSource(source: string | undefined | null): 'played' | 'freeze' | 'recovery' | null {
  if (source === 'played') return 'played';
  if (source === 'freeze') return 'freeze';
  if (source === 'recovery') return 'recovery';
  return null;
}

function buildActivityMap(
  items: Array<StreakActivityItem | string>,
): Map<string, 'played' | 'freeze' | 'recovery'> {
  const map = new Map<string, 'played' | 'freeze' | 'recovery'>();
  for (const item of items) {
    if (typeof item === 'string') {
      map.set(item, 'played');
    } else {
      const src = normaliseSource(item.source);
      if (src) map.set(item.date, src);
    }
  }
  return map;
}

function buildHeatmapWeeks(
  activityByDate: Map<string, 'played' | 'freeze' | 'recovery'>,
  today: Date,
): HeatCell[][] {
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 364);
  start.setDate(start.getDate() - start.getDay());

  const end = new Date(today);
  end.setHours(23, 59, 59, 999);
  const todayKey = toISODate(today);

  const weeks: HeatCell[][] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const week: HeatCell[] = [];
    for (let d = 0; d < 7; d += 1) {
      const iso = toISODate(cursor);
      const isFuture = cursor > end;
      week.push({
        date: iso,
        source: isFuture ? null : activityByDate.get(iso) ?? null,
        isToday: iso === todayKey,
        isFuture,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  }
  return weeks;
}

function buildMonthLabels(weeks: HeatCell[][]): { col: number; label: string }[] {
  const labels: { col: number; label: string }[] = [];
  let lastMonth = -1;
  for (let c = 0; c < weeks.length; c += 1) {
    for (const cell of weeks[c]) {
      if (!cell.isFuture) {
        const d = parseISODate(cell.date);
        const m = d.getMonth();
        if (m !== lastMonth) {
          labels.push({
            col: c,
            label: d.toLocaleDateString(undefined, { month: 'short' }),
          });
          lastMonth = m;
        }
        break;
      }
    }
  }
  return labels;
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

export default function StreakPage() {
  const [status, setStatus] = useState<StreakStatus | null>(null);
  const [activity, setActivity] = useState<StreakActivityRangeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [recovering, setRecovering] = useState(false);
  const [recoverError, setRecoverError] = useState<string | null>(null);
  const [recoverSuccess, setRecoverSuccess] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchStreakStatus(), fetchStreakActivity(365)])
      .then(([s, a]) => {
        if (cancelled) return;
        setStatus(s);
        setActivity(a);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Failed to load streak data';
        setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const activityByDate = useMemo(
    () => buildActivityMap(activity?.activity ?? []),
    [activity],
  );

  const today = useMemo(() => new Date(), []);

  const heatmapWeeks = useMemo(
    () => buildHeatmapWeeks(activityByDate, today),
    [activityByDate, today],
  );

  const monthLabels = useMemo(() => buildMonthLabels(heatmapWeeks), [heatmapWeeks]);

  const weekdayData = useMemo(() => {
    const counts = Array.from({ length: 7 }, () => ({
      played: 0,
      freeze: 0,
      recovery: 0,
    }));
    for (const item of activity?.activity ?? []) {
      const d = parseISODate(item.date);
      const day = d.getDay();
      const src = normaliseSource(item.source);
      if (src && day >= 0 && day < 7) {
        counts[day][src] += 1;
      }
    }
    return WEEKDAY_SHORT.map((label, idx) => ({
      label,
      played: counts[idx].played,
      freeze: counts[idx].freeze,
      recovery: counts[idx].recovery,
    }));
  }, [activity]);

  const monthData = useMemo(() => {
    const map = new Map<string, { played: number; freeze: number; recovery: number }>();
    for (const item of activity?.activity ?? []) {
      const key = item.date.slice(0, 7);
      if (!map.has(key)) map.set(key, { played: 0, freeze: 0, recovery: 0 });
      const bucket = map.get(key)!;
      const src = normaliseSource(item.source);
      if (src) bucket[src] += 1;
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([key, data]) => ({
        label: new Date(`${key}-01T00:00:00`).toLocaleDateString(undefined, {
          month: 'short',
          year: '2-digit',
        }),
        played: data.played,
        freeze: data.freeze,
        recovery: data.recovery,
      }));
  }, [activity]);

  const currentMonthCalendar = useMemo(() => {
    if (!status) return null;
    const [year, monthNum] = status.calendar_month.split('-').map(Number);
    if (!year || !monthNum) return null;

    const first = new Date(year, monthNum - 1, 1);
    const daysInMonth = new Date(year, monthNum, 0).getDate();
    const startWeekday = first.getDay();
    const todayKey = toISODate(today);
    const todayMonthNum = today.getMonth() + 1;
    const todayYear = today.getFullYear();
    const isCurrentMonth =
      todayMonthNum === monthNum && todayYear === year;

    const cells: {
      day: number | null;
      date: string | null;
      source: 'played' | 'freeze' | 'recovery' | null;
      isToday: boolean;
      isFuture: boolean;
    }[] = [];

    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ day: null, date: null, source: null, isToday: false, isFuture: false });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${String(monthNum).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isFuture =
        isCurrentMonth ? iso > todayKey : false;
      cells.push({
        day: d,
        date: iso,
        source: isFuture ? null : activityByDate.get(iso) ?? null,
        isToday: iso === todayKey,
        isFuture,
      });
    }

    return {
      year,
      monthNum,
      monthLabel: first.toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      }),
      cells,
    };
  }, [status, activityByDate, today]);

  const activeDaysThisMonth = useMemo(() => {
    if (!status?.activity_dates) return 0;
    return status.activity_dates.length;
  }, [status]);

  const nextMilestone = useMemo(() => {
    if (!status) return null;
    const current = status.current_streak ?? 0;
    return MILESTONES.find((m) => m.days > current) ?? null;
  }, [status]);

  const handleRecover = async () => {
    setRecovering(true);
    setRecoverError(null);
    setRecoverSuccess(null);
    try {
      const res = await recoverStreak();
      setRecoverSuccess(res.message || 'Streak recovered');
      setRefreshTick((t) => t + 1);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Could not recover streak';
      setRecoverError(message);
    } finally {
      setRecovering(false);
    }
  };

  if (loading) {
    return <div className="dashboard-loading">Loading streak…</div>;
  }
  if (error) return <div className="dashboard-error">{error}</div>;
  if (!status) return null;

  const current = status.current_streak ?? 0;
  const longest = status.longest_streak ?? 0;
  const freezes = status.streak_freezes ?? 0;
  const tickets = status.recovery_tickets ?? 0;
  const playedToday = status.played_today;

  const heroStyle = {
    '--streak-hue': current >= 30 ? '#f59e0b' : current >= 7 ? '#0284c7' : '#18181b',
  } as CSSProperties;

  return (
    <div className="dashboard-page">
      <div className="dashboard-toolbar">
        <h1 className="dashboard-page-title">Streak &amp; Activity</h1>
        <span className="dashboard-muted">
          {status.calendar_month} · {activeDaysThisMonth} active day
          {activeDaysThisMonth === 1 ? '' : 's'} this month
        </span>
      </div>

      {/* Hero */}
      <div className="streak-hero" style={heroStyle}>
        <div className="streak-hero-main">
          <div className="streak-flame">
            <span className="streak-flame-num">{current}</span>
            <span className="streak-flame-label">
              day{current === 1 ? '' : 's'}
            </span>
          </div>

          <div className="streak-hero-info">
            <span className="streak-hero-eyebrow">Current streak</span>
            <h2 className="streak-hero-title">
              {current > 0
                ? `${current} day${current === 1 ? '' : 's'} in a row`
                : 'Start a new streak today'}
            </h2>
            <p className="streak-hero-desc">
              {playedToday
                ? `You've played today — the streak is safe. Last played ${formatDate(
                    status.last_played_date,
                  )}.`
                : current > 0
                  ? `You haven't played today yet. Complete any puzzle to keep the streak alive. Last played ${formatDate(
                      status.last_played_date,
                    )}.`
                  : `Play a puzzle to begin a new streak. Longest so far: ${longest} day${longest === 1 ? '' : 's'}.`}
            </p>
            <div className="streak-hero-pills">
              <span
                className={`streak-pill ${
                  playedToday ? 'is-success' : 'is-warning'
                }`}
              >
                {playedToday ? '✓ Played today' : '⏳ Not played yet'}
              </span>
              <span className="streak-pill">
                Longest: {longest} day{longest === 1 ? '' : 's'}
              </span>
              {nextMilestone ? (
                <span className="streak-pill is-muted">
                  Next milestone: {nextMilestone.days} days
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Recovery banner */}
      {status.can_recover && status.recoverable_date ? (
        <div className="streak-recover-card">
          <div className="streak-recover-left">
            <div className="streak-recover-heading">
              <span className="streak-recover-icon">⟲</span>
              <h2>Recover your streak</h2>
            </div>
            <p className="dashboard-muted">
              You missed{' '}
              <strong>{formatLongDate(status.recoverable_date)}</strong>. Use one
              recovery ticket to bring your streak back. You have{' '}
              <strong>{tickets}</strong> ticket{tickets === 1 ? '' : 's'} left.
            </p>
            {recoverSuccess ? (
              <p className="streak-recover-success">✓ {recoverSuccess}</p>
            ) : null}
            {recoverError ? (
              <p className="streak-recover-error">⚠ {recoverError}</p>
            ) : null}
          </div>
          <div className="streak-recover-right">
            <button
              type="button"
              className="streak-recover-btn"
              onClick={handleRecover}
              disabled={recovering}
            >
              {recovering ? 'Recovering…' : 'Recover streak'}
            </button>
          </div>
        </div>
      ) : tickets > 0 ? (
        <div className="dashboard-chart-card">
          <h2>Recovery</h2>
          <p className="dashboard-muted">
            You have <strong>{tickets}</strong> recovery ticket
            {tickets === 1 ? '' : 's'}. If you miss a day, you can use one to
            restore your streak.
          </p>
        </div>
      ) : null}

      {/* KPI row */}
      <div className="dashboard-kpi-grid">
        <StatCard
          label="Current Streak"
          value={`${current} day${current === 1 ? '' : 's'}`}
          hint={playedToday ? 'Played today' : 'Play today to extend'}
          accent={current >= 7 ? 'success' : 'info'}
        />
        <StatCard
          label="Longest Streak"
          value={`${longest} day${longest === 1 ? '' : 's'}`}
          hint="Personal record"
        />
        <StatCard
          label="Freezes"
          value={freezes.toLocaleString()}
          hint="Auto-protect a missed day"
          accent="warn"
        />
        <StatCard
          label="Recovery Tickets"
          value={tickets.toLocaleString()}
          hint="Restore a lost streak"
          accent="info"
        />
      </div>

      {/* Milestones */}
      <div className="dashboard-chart-card">
        <h2>Milestones</h2>
        <div className="streak-milestones">
          {MILESTONES.map((m) => {
            const achieved = longest >= m.days;
            const inProgress = !achieved && current > 0 && current >= Math.max(1, Math.floor(m.days * 0.5));
            const progress = Math.min(
              100,
              Math.round((current / m.days) * 100),
            );
            return (
              <div
                key={m.days}
                className={`streak-milestone${achieved ? ' is-achieved' : ''}${
                  inProgress ? ' is-in-progress' : ''
                }`}
              >
                <div className="streak-milestone-days">
                  {m.days}
                  <span className="streak-milestone-unit">d</span>
                </div>
                <div className="streak-milestone-name">{m.name}</div>
                {achieved ? (
                  <div className="streak-milestone-check">✓ Achieved</div>
                ) : (
                  <div className="streak-milestone-bar">
                    <div
                      className="streak-milestone-bar-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 52-week heatmap */}
      <div className="dashboard-chart-card">
        <div className="dashboard-toolbar">
          <h2>Activity — Last 52 Weeks</h2>
          <div className="streak-heat-legend">
            <span><i className="streak-heat-swatch is-empty" /> None</span>
            <span><i className="streak-heat-swatch is-played" /> Played</span>
            <span><i className="streak-heat-swatch is-freeze" /> Freeze</span>
            <span><i className="streak-heat-swatch is-recovery" /> Recovery</span>
          </div>
        </div>

        <div className="streak-heatmap-wrap">
          <div className="streak-heatmap-months">
            {monthLabels.map((ml) => (
              <span
                key={`${ml.col}-${ml.label}`}
                className="streak-heatmap-month"
                style={{ gridColumnStart: ml.col + 1 }}
              >
                {ml.label}
              </span>
            ))}
          </div>

          <div className="streak-heatmap">
            <div className="streak-heatmap-weekdays">
              {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((label, i) => (
                <div key={i} className="streak-heatmap-weekday">
                  {label}
                </div>
              ))}
            </div>
            <div
              className="streak-heatmap-grid"
              style={{
                gridTemplateColumns: `repeat(${heatmapWeeks.length}, minmax(0, 1fr))`,
              }}
            >
              {heatmapWeeks.map((week, colIdx) =>
                week.map((cell, rowIdx) => (
                  <div
                    key={`${colIdx}-${rowIdx}`}
                    className={[
                      'streak-heat-cell',
                      cell.isFuture ? 'is-future' : '',
                      cell.source ? `is-${cell.source}` : 'is-empty',
                      cell.isToday ? 'is-today' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      gridColumn: colIdx + 1,
                      gridRow: rowIdx + 1,
                    }}
                    title={`${formatLongDate(cell.date)} — ${sourceLabel(
                      cell.source,
                    )}`}
                  />
                )),
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Current month calendar */}
      {currentMonthCalendar ? (
        <div className="dashboard-chart-card">
          <div className="dashboard-toolbar">
            <h2>{currentMonthCalendar.monthLabel}</h2>
            <div className="streak-heat-legend">
              <span><i className="streak-heat-swatch is-played" /> Played</span>
              <span><i className="streak-heat-swatch is-freeze" /> Freeze</span>
              <span><i className="streak-heat-swatch is-recovery" /> Recovery</span>
            </div>
          </div>

          <div className="streak-calendar">
            {WEEKDAY_SHORT.map((d) => (
              <div key={d} className="streak-cal-weekday">
                {d}
              </div>
            ))}
            {currentMonthCalendar.cells.map((cell, idx) => (
              <div
                key={idx}
                className={[
                  'streak-cal-cell',
                  cell.day === null ? 'is-empty' : '',
                  cell.source ? `is-${cell.source}` : '',
                  cell.isToday ? 'is-today' : '',
                  cell.isFuture ? 'is-future' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                title={
                  cell.date
                    ? `${formatLongDate(cell.date)} — ${sourceLabel(
                        cell.source,
                      )}`
                    : undefined
                }
              >
                {cell.day ?? ''}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Charts */}
      <div className="dashboard-mode-grid">
        <div className="dashboard-chart-card">
          <h2>Active Days per Month</h2>
          {monthData.length === 0 ? (
            <div className="dashboard-muted">No activity recorded yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={monthData}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" stroke="var(--text-3)" fontSize={11} />
                <YAxis
                  stroke="var(--text-3)"
                  fontSize={12}
                  allowDecimals={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="played"
                  name="Played"
                  stackId="activity"
                  fill="#18181b"
                />
                <Bar
                  dataKey="freeze"
                  name="Freeze"
                  stackId="activity"
                  fill="#3b82f6"
                />
                <Bar
                  dataKey="recovery"
                  name="Recovery"
                  stackId="activity"
                  fill="#d97706"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="dashboard-chart-card">
          <h2>Activity by Weekday</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={weekdayData}
              margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" stroke="var(--text-3)" fontSize={12} />
              <YAxis
                stroke="var(--text-3)"
                fontSize={12}
                allowDecimals={false}
              />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="played"
                name="Played"
                stackId="activity"
                fill="#18181b"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="freeze"
                name="Freeze"
                stackId="activity"
                fill="#3b82f6"
              />
              <Bar
                dataKey="recovery"
                name="Recovery"
                stackId="activity"
                fill="#d97706"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Rules */}
      <div className="dashboard-chart-card">
        <h2>How Streaks Work</h2>
        <div className="streak-rules">
          <div className="streak-rule">
            <span className="streak-rule-num">1</span>
            <div>
              <strong>Play every day</strong>
              <p className="dashboard-muted">
                Complete any Classic or Killer puzzle to extend your streak. The
                daily challenge also counts.
              </p>
            </div>
          </div>
          <div className="streak-rule">
            <span className="streak-rule-num">2</span>
            <div>
              <strong>Freezes save a missed day</strong>
              <p className="dashboard-muted">
                If you have a freeze, missing one day won't break the streak — a
                freeze is consumed automatically.
              </p>
            </div>
          </div>
          <div className="streak-rule">
            <span className="streak-rule-num">3</span>
            <div>
              <strong>Recovery tickets restore a lost streak</strong>
              <p className="dashboard-muted">
                Missed a day without a freeze? Use a recovery ticket within 24
                hours to bring the streak back.
              </p>
            </div>
          </div>
          <div className="streak-rule">
            <span className="streak-rule-num">4</span>
            <div>
              <strong>Longest streak is forever</strong>
              <p className="dashboard-muted">
                Your record streak is preserved even if the current streak
                breaks.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}