import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../components/dashboard/StatCard';
import { fetchPersonalBests } from '../api/stats';
import type {
  PersonalBestEntry,
  PersonalBestMove,
  PersonalBestsResponse,
} from '../types/stats';

const MODES = ['classic', 'killer'] as const;
type Mode = (typeof MODES)[number];

const DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'] as const;
type Difficulty = (typeof DIFFICULTIES)[number];

interface PbCell {
  key: string;
  mode: Mode;
  difficulty: Difficulty;
  entry: PersonalBestEntry | null;
}

const INTERVAL_BUCKETS: { label: string; min: number; max: number }[] = [
  { label: '< 2s', min: 0, max: 2000 },
  { label: '2–5s', min: 2000, max: 5000 },
  { label: '5–10s', min: 5000, max: 10000 },
  { label: '10–20s', min: 10000, max: 20000 },
  { label: '20s+', min: 20000, max: Number.POSITIVE_INFINITY },
];

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatMs(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const totalSec = ms / 1000;
  const m = Math.floor(totalSec / 60);
  const s = totalSec - m * 60;
  const whole = Math.floor(s);
  const tenths = Math.floor((s - whole) * 10);
  if (m > 0) {
    return `${m}:${String(whole).padStart(2, '0')}.${tenths}`;
  }
  return `${whole}.${tenths}s`;
}

function formatPace(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0.0s';
  const sec = ms / 1000;
  if (sec < 10) return `${sec.toFixed(1)}s`;
  return `${Math.round(sec)}s`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface PaceStats {
  intervals: number[];
  avgIntervalMs: number;
  medianIntervalMs: number;
  fastestMs: number;
  fastestIdx: number;
  slowestMs: number;
  slowestIdx: number;
  openingAvgMs: number;
  closingAvgMs: number;
  topPauseIndices: number[];
  topPauseSet: Set<number>;
  curve: { seconds: number; moves: number }[];
  intervalBars: {
    move: number;
    seconds: number;
    intervalMs: number;
    row: number;
    col: number;
    value: number;
    isTopPause: boolean;
  }[];
  bucketCounts: { label: string; count: number }[];
  moveMap: Map<string, { index: number; move: PersonalBestMove; intervalMs: number }>;
  givenCells: { row: number; col: number }[];
}

function computePace(moves: PersonalBestMove[]): PaceStats | null {
  if (!moves || moves.length === 0) return null;

  const intervals: number[] = moves.map((m, i) => {
    const prev = i === 0 ? 0 : moves[i - 1].timestamp_ms;
    return Math.max(0, m.timestamp_ms - prev);
  });

  const sorted = [...intervals].sort((a, b) => a - b);
  const sum = intervals.reduce((a, b) => a + b, 0);
  const avg = sum / intervals.length;
  const median =
    sorted.length % 2 === 1
      ? sorted[(sorted.length - 1) / 2]
      : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;

  let fastestIdx = 0;
  let slowestIdx = 0;
  intervals.forEach((v, i) => {
    if (v < intervals[fastestIdx]) fastestIdx = i;
    if (v > intervals[slowestIdx]) slowestIdx = i;
  });

  const q = Math.max(1, Math.floor(moves.length * 0.25));
  const opening = intervals.slice(0, q);
  const closing = intervals.slice(-q);
  const avgOf = (arr: number[]) =>
    arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  const topPauseIndices = intervals
    .map((v, i) => ({ v, i }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 5)
    .map((x) => x.i);
  const topPauseSet = new Set(topPauseIndices);

  const curve = [
    { seconds: 0, moves: 0 },
    ...moves.map((m, i) => ({
      seconds: Number((m.timestamp_ms / 1000).toFixed(1)),
      moves: i + 1,
    })),
  ];

  const intervalBars = moves.map((m, i) => ({
    move: i + 1,
    seconds: Number((intervals[i] / 1000).toFixed(2)),
    intervalMs: intervals[i],
    row: m.row,
    col: m.col,
    value: m.value,
    isTopPause: topPauseSet.has(i),
  }));

  const bucketCounts = INTERVAL_BUCKETS.map((b) => ({
    label: b.label,
    count: intervals.filter((v) => v >= b.min && v < b.max).length,
  }));

  const moveMap = new Map<
    string,
    { index: number; move: PersonalBestMove; intervalMs: number }
  >();
  moves.forEach((m, i) => {
    moveMap.set(`${m.row}-${m.col}`, { index: i, move: m, intervalMs: intervals[i] });
  });

  const givenCells: { row: number; col: number }[] = [];
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      if (!moveMap.has(`${r}-${c}`)) {
        givenCells.push({ row: r, col: c });
      }
    }
  }

  return {
    intervals,
    avgIntervalMs: avg,
    medianIntervalMs: median,
    fastestMs: intervals[fastestIdx],
    fastestIdx,
    slowestMs: intervals[slowestIdx],
    slowestIdx,
    openingAvgMs: avgOf(opening),
    closingAvgMs: avgOf(closing),
    topPauseIndices,
    topPauseSet,
    curve,
    intervalBars,
    bucketCounts,
    moveMap,
    givenCells,
  };
}

function heatClass(intervalMs: number): string {
  if (intervalMs < 2000) return 'pb-heat-1';
  if (intervalMs < 5000) return 'pb-heat-2';
  if (intervalMs < 10000) return 'pb-heat-3';
  if (intervalMs < 20000) return 'pb-heat-4';
  return 'pb-heat-5';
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

export default function PersonalBestsPage() {
  const [data, setData] = useState<PersonalBestsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchPersonalBests()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Failed to load personal bests';
        setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const matrix = useMemo<PbCell[]>(() => {
    const map = data?.personal_bests ?? {};
    const cells: PbCell[] = [];
    for (const mode of MODES) {
      for (const difficulty of DIFFICULTIES) {
        const key = `${mode}_${difficulty}`;
        cells.push({
          key,
          mode,
          difficulty,
          entry: map[key] ?? null,
        });
      }
    }
    return cells;
  }, [data]);

  const setEntries = useMemo(
    () => matrix.filter((c) => c.entry !== null),
    [matrix],
  );

  const fastestEntryKey = useMemo(() => {
    if (setEntries.length === 0) return null;
    return setEntries.reduce((best, cur) =>
      (cur.entry?.elapsed_ms ?? Infinity) < (best.entry?.elapsed_ms ?? Infinity)
        ? cur
        : best,
    ).key;
  }, [setEntries]);

  const effectiveSelectedKey =
    selectedKey ?? fastestEntryKey ?? setEntries[0]?.key ?? null;

  const selectedCell = useMemo(
    () => matrix.find((c) => c.key === effectiveSelectedKey) ?? null,
    [matrix, effectiveSelectedKey],
  );

  const pace = useMemo(
    () => computePace(selectedCell?.entry?.moves ?? []),
    [selectedCell],
  );

  const totalMovesTracked = useMemo(
    () =>
      setEntries.reduce((sum, c) => sum + (c.entry?.moves?.length ?? 0), 0),
    [setEntries],
  );

  const fastestOverallMs = useMemo(() => {
    if (setEntries.length === 0) return null;
    return Math.min(...setEntries.map((c) => c.entry?.elapsed_ms ?? Infinity));
  }, [setEntries]);

  const averagePbMs = useMemo(() => {
    if (setEntries.length === 0) return 0;
    return (
      setEntries.reduce((sum, c) => sum + (c.entry?.elapsed_ms ?? 0), 0) /
      setEntries.length
    );
  }, [setEntries]);

  const bestByDifficultyChart = useMemo(() => {
    const map = data?.personal_bests ?? {};
    return DIFFICULTIES.map((difficulty) => {
      const classic = map[`classic_${difficulty}`];
      const killer = map[`killer_${difficulty}`];
      return {
        difficulty: capitalise(difficulty),
        Classic: classic ? Number((classic.elapsed_ms / 1000).toFixed(1)) : 0,
        Killer: killer ? Number((killer.elapsed_ms / 1000).toFixed(1)) : 0,
      };
    });
  }, [data]);

  const movesCountChart = useMemo(() => {
    const map = data?.personal_bests ?? {};
    return DIFFICULTIES.map((difficulty) => {
      const classic = map[`classic_${difficulty}`];
      const killer = map[`killer_${difficulty}`];
      return {
        difficulty: capitalise(difficulty),
        Classic: classic?.moves?.length ?? 0,
        Killer: killer?.moves?.length ?? 0,
      };
    });
  }, [data]);

  if (loading) {
    return (
      <div className="dashboard-loading">Loading personal bests…</div>
    );
  }

  if (error) {
    return <div className="dashboard-error">{error}</div>;
  }

  const hasAnyPb = setEntries.length > 0;

  return (
    <div className="dashboard-page">
      <div className="dashboard-toolbar">
        <h1 className="dashboard-page-title">Personal Bests</h1>
        <span className="dashboard-muted">
          {setEntries.length} of {matrix.length} records set ·{' '}
          {totalMovesTracked.toLocaleString()} moves tracked
        </span>
      </div>

      <div className="dashboard-kpi-grid">
        <StatCard
          label="Records Set"
          value={`${setEntries.length} / ${matrix.length}`}
          hint="Classic & Killer × 4 difficulties"
          accent="info"
        />
        <StatCard
          label="Fastest PB"
          value={fastestOverallMs !== null ? formatMs(fastestOverallMs) : '—'}
          hint={
            fastestOverallMs !== null && fastestEntryKey
              ? `${capitalise(fastestEntryKey.split('_')[0])} · ${capitalise(
                  fastestEntryKey.split('_')[1],
                )}`
              : 'No records yet'
          }
          accent="success"
        />
        <StatCard
          label="Average PB Time"
          value={hasAnyPb ? formatMs(averagePbMs) : '—'}
          hint="Across set records"
        />
        <StatCard
          label="Moves Tracked"
          value={totalMovesTracked.toLocaleString()}
          hint="For pace analysis"
          accent="warn"
        />
      </div>

      {!hasAnyPb ? (
        <div className="dashboard-chart-card pb-empty-card">
          <h2>No personal bests yet</h2>
          <p className="dashboard-muted">
            Finish a Classic or Killer puzzle and submit its move timestamps to
            record your first personal best. Once set, this page unlocks full
            pace and think-time analysis for every difficulty.
          </p>
        </div>
      ) : null}

      {/* 2 x 4 PB matrix */}
      <div className="dashboard-chart-card">
        <h2>Personal Best Matrix</h2>
        <div className="pb-matrix">
          <div className="pb-matrix-corner">Mode</div>
          {DIFFICULTIES.map((d) => (
            <div key={d} className="pb-matrix-col-head">
              <span className={`dashboard-badge dashboard-badge--${d}`}>
                {capitalise(d)}
              </span>
            </div>
          ))}

          {MODES.map((mode) => (
            <div key={mode} className="pb-matrix-row-group">
              <div className="pb-matrix-row-head">
                {capitalise(mode)}
              </div>
              {DIFFICULTIES.map((difficulty) => {
                const key = `${mode}_${difficulty}`;
                const cell = matrix.find((c) => c.key === key);
                const entry = cell?.entry ?? null;
                const isSelected = effectiveSelectedKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className={[
                      'pb-tile',
                      entry ? 'has-pb' : 'is-empty',
                      isSelected ? 'is-selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => entry && setSelectedKey(key)}
                    disabled={!entry}
                  >
                    {entry ? (
                      <>
                        <span className="pb-tile-time">
                          {formatMs(entry.elapsed_ms)}
                        </span>
                        <span className="pb-tile-meta">
                          {entry.moves?.length ?? 0} moves
                        </span>
                        <span className="pb-tile-date">
                          {formatDate(entry.updated_at)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="pb-tile-empty-label">Not set</span>
                        <span className="pb-tile-meta">Play to record</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="dashboard-mode-grid">
        <div className="dashboard-chart-card">
          <h2>Best Time by Difficulty (seconds)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={bestByDifficultyChart}
              margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="difficulty" stroke="var(--text-3)" fontSize={12} />
              <YAxis stroke="var(--text-3)" fontSize={12} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Classic" fill="#18181b" radius={[5, 5, 0, 0]} />
              <Bar dataKey="Killer" fill="#0284c7" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="dashboard-chart-card">
          <h2>Moves per Record</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={movesCountChart}
              margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="difficulty" stroke="var(--text-3)" fontSize={12} />
              <YAxis
                stroke="var(--text-3)"
                fontSize={12}
                allowDecimals={false}
              />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Classic" fill="#18181b" radius={[5, 5, 0, 0]} />
              <Bar dataKey="Killer" fill="#16a34a" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pace analysis for selected PB */}
      {selectedCell && selectedCell.entry && pace ? (
        <>
          <div className="dashboard-chart-card pb-pace-card">
            <div className="dashboard-toolbar">
              <h2>
                Pace Analysis — {capitalise(selectedCell.mode)} ·{' '}
                {capitalise(selectedCell.difficulty)}
              </h2>
              <span className="dashboard-muted">
                {formatMs(selectedCell.entry.elapsed_ms)} ·{' '}
                {selectedCell.entry.moves.length} moves · set{' '}
                {formatDate(selectedCell.entry.updated_at)}
              </span>
            </div>

            <div className="pb-pace-kpis">
              <div className="pb-pace-kpi">
                <span>Avg think time</span>
                <strong>{formatPace(pace.avgIntervalMs)}</strong>
              </div>
              <div className="pb-pace-kpi">
                <span>Median interval</span>
                <strong>{formatPace(pace.medianIntervalMs)}</strong>
              </div>
              <div className="pb-pace-kpi">
                <span>Fastest move</span>
                <strong>{formatPace(pace.fastestMs)}</strong>
                <em>
                  Move #{pace.fastestIdx + 1} · R{selectedCell.entry.moves[pace.fastestIdx].row + 1}
                  C{selectedCell.entry.moves[pace.fastestIdx].col + 1}
                </em>
              </div>
              <div className="pb-pace-kpi pb-pace-kpi--warn">
                <span>Longest pause</span>
                <strong>{formatPace(pace.slowestMs)}</strong>
                <em>
                  Move #{pace.slowestIdx + 1} · R{selectedCell.entry.moves[pace.slowestIdx].row + 1}
                  C{selectedCell.entry.moves[pace.slowestIdx].col + 1} ={' '}
                  {selectedCell.entry.moves[pace.slowestIdx].value}
                </em>
              </div>
              <div className="pb-pace-kpi">
                <span>Opening quarter</span>
                <strong>{formatPace(pace.openingAvgMs)}</strong>
                <em>First 25% of moves</em>
              </div>
              <div className="pb-pace-kpi">
                <span>Closing quarter</span>
                <strong>{formatPace(pace.closingAvgMs)}</strong>
                <em>Last 25% of moves</em>
              </div>
            </div>
          </div>

          <div className="dashboard-mode-grid">
            <div className="dashboard-chart-card">
              <h2>Solve Curve — Moves vs Elapsed Time</h2>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart
                  data={pace.curve}
                  margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="pbCurveFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#18181b" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#18181b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="seconds"
                    type="number"
                    stroke="var(--text-3)"
                    fontSize={11}
                    unit="s"
                    domain={['dataMin', 'dataMax']}
                  />
                  <YAxis
                    stroke="var(--text-3)"
                    fontSize={11}
                    allowDecimals={false}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="moves"
                    name="Moves placed"
                    stroke="#18181b"
                    strokeWidth={2}
                    fill="url(#pbCurveFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
              <p className="dashboard-muted" style={{ marginTop: '.5rem' }}>
                A steeper curve means faster progress; flat stretches are think
                pauses.
              </p>
            </div>

            <div className="dashboard-chart-card">
              <h2>Think Time per Move (seconds)</h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={pace.intervalBars}
                  margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="move" stroke="var(--text-3)" fontSize={10} />
                  <YAxis stroke="var(--text-3)" fontSize={11} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="seconds" name="Seconds">
                    {pace.intervalBars.map((bar) => (
                      <Cell
                        key={bar.move}
                        fill={bar.isTopPause ? '#dc2626' : '#52525b'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <p className="dashboard-muted" style={{ marginTop: '.5rem' }}>
                Red bars mark the 5 longest pauses.
              </p>
            </div>
          </div>

          <div className="dashboard-mode-grid">
            <div className="dashboard-chart-card">
              <h2>Move Heatmap</h2>
              <div className="pb-board">
                {Array.from({ length: 9 }, (_, r) => (
                  <div key={r} className="pb-board-row">
                    {Array.from({ length: 9 }, (_, c) => {
                      const key = `${r}-${c}`;
                      const cellInfo = pace.moveMap.get(key);
                      if (!cellInfo) {
                        return (
                          <div
                            key={key}
                            className="pb-board-cell is-given"
                            title={`R${r + 1}C${c + 1} · given`}
                          />
                        );
                      }
                      const isTop = pace.topPauseSet.has(cellInfo.index);
                      return (
                        <div
                          key={key}
                          className={`pb-board-cell ${heatClass(
                            cellInfo.intervalMs,
                          )}${isTop ? ' is-top-pause' : ''}`}
                          title={`R${r + 1}C${c + 1} = ${cellInfo.move.value} · move #${
                            cellInfo.index + 1
                          } · think ${formatPace(cellInfo.intervalMs)}`}
                        >
                          {cellInfo.move.value}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              <div className="pb-heat-legend">
                <span><i className="pb-heat-swatch pb-heat-1" /> &lt;2s</span>
                <span><i className="pb-heat-swatch pb-heat-2" /> 2–5s</span>
                <span><i className="pb-heat-swatch pb-heat-3" /> 5–10s</span>
                <span><i className="pb-heat-swatch pb-heat-4" /> 10–20s</span>
                <span><i className="pb-heat-swatch pb-heat-5" /> 20s+</span>
                <span><i className="pb-heat-swatch is-given" /> Given</span>
              </div>
            </div>

            <div className="dashboard-chart-card">
              <h2>Longest Pauses</h2>
              {pace.topPauseIndices.length === 0 ? (
                <div className="dashboard-muted">No moves to analyze.</div>
              ) : (
                <ol className="pb-pause-list">
                  {pace.topPauseIndices.map((idx) => {
                    const move = selectedCell.entry!.moves[idx];
                    const interval = pace.intervals[idx];
                    return (
                      <li key={idx} className="pb-pause-item">
                        <span className="pb-pause-rank">#{idx + 1}</span>
                        <span className="pb-pause-cell">
                          R{move.row + 1}C{move.col + 1} = {move.value}
                        </span>
                        <span className="pb-pause-time">
                          {formatPace(interval)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}

              <h2 style={{ marginTop: '1.25rem' }}>Think-Time Distribution</h2>
              <ResponsiveContainer width="100%" height={170}>
                <BarChart
                  data={pace.bucketCounts}
                  margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" stroke="var(--text-3)" fontSize={11} />
                  <YAxis
                    stroke="var(--text-3)"
                    fontSize={11}
                    allowDecimals={false}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar
                    dataKey="count"
                    name="Moves"
                    fill="#0284c7"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}