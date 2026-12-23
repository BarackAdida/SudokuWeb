import { useEffect, useState } from 'react';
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
import {
  fetchClassicStats,
  fetchKillerStats,
  fetchStreakStatus,
  fetchUserRank,
} from '../api/stats';
import type { ModeStats, RankSummary, StreakStatus } from '../types/stats';

export default function DashboardPage() {
  const [classic, setClassic] = useState<ModeStats | null>(null);
  const [killer, setKiller] = useState<ModeStats | null>(null);
  const [streak, setStreak] = useState<StreakStatus | null>(null);
  const [rank, setRank] = useState<RankSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchClassicStats(),
      fetchKillerStats(),
      fetchStreakStatus().catch(() => null),
      fetchUserRank().catch(() => null),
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
          <BarChart data={difficultyData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="difficulty" stroke="var(--text-3)" fontSize={12} />
            <YAxis stroke="var(--text-3)" fontSize={12} />
            <Tooltip
              cursor={{ fill: 'rgba(24, 24, 27, 0.04)' }}
              contentStyle={{
                background: '#ffffff',
                border: '1px solid #e4e4e7',
                borderRadius: 8,
                color: '#09090b',
              }}
              labelStyle={{ color: '#09090b', fontWeight: 600 }}
            />
            <Bar dataKey="best" fill="var(--btn-bg)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {rank ? (
        <div className="dashboard-chart-card">
          <h2>Rank tier</h2>
          <pre className="dashboard-raw">{JSON.stringify(rank, null, 2)}</pre>
          <p className="dashboard-muted">
            Once you confirm the exact shape returned by{' '}
            <code>/api/rank/</code>, I'll swap this out for a proper
            badge card.
          </p>
        </div>
      ) : null}
    </div>
  );
}