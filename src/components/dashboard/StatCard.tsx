import type { ReactNode } from 'react';

interface Props {
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: 'default' | 'success' | 'info' | 'warn';
}

export default function StatCard({
  label,
  value,
  hint,
  accent = 'default',
}: Props) {
  return (
    <div className={`dashboard-stat dashboard-stat--${accent}`}>
      <div className="dashboard-stat-label">{label}</div>
      <div className="dashboard-stat-value">{value}</div>
      {hint ? <div className="dashboard-stat-hint">{hint}</div> : null}
    </div>
  );
}