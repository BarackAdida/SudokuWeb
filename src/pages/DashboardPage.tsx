import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../components/dashboard/StatCard';
import RankEmblem from '../components/dashboard/RankEmblem';
import {
  fetchClassicStats,
  fetchKillerStats,
  fetchStreakStatus,
} from '../api/stats';
import { fetchMyRank } from '../api/achievements';
import type { ModeStats, StreakStatus } from '../types/stats';
import type { RankPayload } from '../types/achievements';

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

export default function DashboardPage() {
  const [classic, setClassic] = useState<ModeStats | null>(null);
  const [killer, setKiller] = useState<ModeStats | null>(null);
  const [streak, setStreak] = useState<StreakStatus | null>(null);
  const [rank, setRank] = useState<RankPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchClassicStats(),
      fetchKillerStats(),
      fetchStreakStatus().catch(() => null),
      fetchMyRank().catch(() => null),
    ])
      .then(([c, k, s, r]) => {
        if (cancelled) return;
        setClassic(c);
        setKiller(k);
        setStreak(s);
        setRank(r);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message || 'Failed to load stats');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <div className="dashboard-loading">Loading your stats…</div>;
  if (error) return <div className="dashboard-error">{error}</div>;
  if (!classic || !killer) return null;

  const totalScore = classic.total_score + killer.total_score;
  const bestScore = Math.max(classic.best_score, killer.best_score);
  const totalGames = classic.total_played + killer.total_played;
  const totalFinished = classic.total_finished + killer.total_finished;

  const difficultyData = classic.by_level.map((d) => ({
    difficulty: d.difficulty[0].toUpperCase() + d.difficulty.slice(1),
    best: d.best_score,
  }));

  const heroStyle = rank
    ? ({
        '--rank-color': rank.color,
        '--rank-accent': rank.accent,
        '--rank-soft': hexToRgba(rank.color, 0.14),
        '--rank-glow': hexToRgba(rank.color, 0.32),
      } as CSSProperties)
    : undefined;

  return (
    <div className="dashboard-page">
      <h1 className="dashboard-page-title">Overview</h1>

      <div className="dashboard-kpi-grid">
        <StatCard
          label="Total score"
          value={totalScore.toLocaleString()}
          hint="Classic + Killer"
          accent="info"
        />
        <StatCard
          label="Best single score"
          value={bestScore}
          hint="Across both modes"
          accent="success"
        />
        <StatCard
          label="Games played"
          value={totalGames.toLocaleString()}
          hint={`${totalFinished.toLocaleString()} finished`}
        />
        <StatCard
          label="Current streak"
          value={streak?.current_streak ?? '—'}
          hint={streak ? `Longest: ${streak.longest_streak}` : undefined}
          accent="warn"
        />
      </div>

      <div className="dashboard-mode-grid">
        <div className="dashboard-mode-card">
          <h2>Classic Sudoku</h2>
          <div className="dashboard-mode-row">
            <span>Total score</span>
            <strong>{classic.total_score.toLocaleString()}</strong>
          </div>
          <div className="dashboard-mode-row">
            <span>Best score</span>
            <strong>{classic.best_score}</strong>
          </div>
          <div className="dashboard-mode-row">
            <span>Games played</span>
            <strong>{classic.total_played}</strong>
          </div>
          <div className="dashboard-mode-row">
            <span>Average</span>
            <strong>{classic.average_score.toFixed(1)}</strong>
          </div>
        </div>
        <div className="dashboard-mode-card">
          <h2>Killer Sudoku</h2>
          <div className="dashboard-mode-row">
            <span>Total score</span>
            <strong>{killer.total_score.toLocaleString()}</strong>
          </div>
          <div className="dashboard-mode-row">
            <span>Best score</span>
            <strong>{killer.best_score}</strong>
          </div>
          <div className="dashboard-mode-row">
            <span>Games played</span>
            <strong>{killer.total_played}</strong>
          </div>
          <div className="dashboard-mode-row">
            <span>Average</span>
            <strong>{killer.average_score.toFixed(1)}</strong>
          </div>
        </div>
      </div>

      <div className="dashboard-chart-card">
        <h2>Best score by difficulty — Classic</h2>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={difficultyData}
            margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--d-chart-grid)" />
            <XAxis
              dataKey="difficulty"
              stroke="var(--d-chart-axis)"
              fontSize={12}
            />
            <YAxis stroke="var(--d-chart-axis)" fontSize={12} />
            <Tooltip
              cursor={{ fill: 'var(--d-hairline)' }}
              contentStyle={{
                background: 'var(--d-tooltip-bg)',
                border: '1px solid var(--d-tooltip-border)',
                borderRadius: 8,
                color: 'var(--d-tooltip-text)',
              }}
              labelStyle={{
                color: 'var(--d-tooltip-text)',
                fontWeight: 600,
              }}
            />
            <Bar
              dataKey="best"
              fill="var(--d-chart-primary)"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {rank ? (
        <div className="ach-hero" style={heroStyle}>
          <div className="rank-hero-main">
            <div className="rank-hero-emblem-wrap">
              <RankEmblem
                tier={rank.tier}
                color={rank.color}
                accent={rank.accent}
                name={rank.full_name}
                size="xl"
                spin={rank.tier === 9}
              />
            </div>

            <div className="rank-hero-info">
              <div className="rank-hero-eyebrow">Current Rank</div>
              <h2 className="rank-hero-title">{rank.full_name}</h2>
              <p className="rank-hero-desc">{rank.description}</p>

              <div className="rank-hero-points-row">
                <span>
                  <strong>{rank.points.toLocaleString()}</strong> /{' '}
                  {rank.total_points.toLocaleString()} pts
                </span>
                <span className="dashboard-muted">
                  Stage {rank.stage_index + 1} of {rank.total_stages}
                </span>
              </div>

              <div className="rank-progress-track">
                <div
                  className="rank-progress-fill"
                  style={{ width: `${rank.progress_pct}%` }}
                />
              </div>

              {rank.next_rank ? (
                <p className="rank-hero-next">
                  {rank.to_next.toLocaleString()} pts to{' '}
                  <strong>{rank.next_rank.full_name}</strong>{' '}
                  <span className="dashboard-muted">
                    ({rank.next_rank.points_required.toLocaleString()} total)
                  </span>
                </p>
              ) : (
                <p className="rank-hero-next">
                  Maximum rank reached — you are the Grid Sovereign.
                </p>
              )}

              <div style={{ marginTop: '0.35rem' }}>
                <Link
                  to="/dashboard/achievements"
                  className="dash-btn-sm"
                  style={{ textDecoration: 'none' }}
                >
                  View achievements →
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}