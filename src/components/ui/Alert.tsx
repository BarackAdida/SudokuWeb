import type { ReactNode } from 'react';

type Kind = 'error' | 'success' | 'info';

const ICONS: Record<Kind, string> = {
  error: '⚠',
  success: '✓',
  info: 'ℹ',
};

export default function Alert({ kind, children }: { kind: Kind; children: ReactNode }) {
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <span className="alert-icon" aria-hidden="true">
        {ICONS[kind]}
      </span>
      <span>{children}</span>
    </div>
  );
}
