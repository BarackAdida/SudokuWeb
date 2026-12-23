import type { CSSProperties } from 'react';

const rankModules = import.meta.glob('../../assets/rank/raw/*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function buildRankMap(): Record<number, string> {
  const map: Record<number, string> = {};
  for (const [path, url] of Object.entries(rankModules)) {
    const filename = path.split('/').pop() || '';
    const match = filename.match(/rank[\s_-]?(\d+)/i);
    if (match) {
      const tier = parseInt(match[1], 10);
      if (tier >= 1 && tier <= 9) {
        map[tier] = url;
      }
    }
  }
  return map;
}

const RANK_IMAGE_MAP = buildRankMap();

interface RankEmblemProps {
  tier: number;
  color?: string;
  accent?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  spin?: boolean;
  className?: string;
}

export default function RankEmblem({
  tier,
  color = '#94a3b8',
  accent = '#cbd5e1',
  name,
  size = 'md',
  spin,
  className = '',
}: RankEmblemProps) {
  const url = RANK_IMAGE_MAP[tier];
  const shouldSpin = spin ?? tier === 9;

  const style = {
    '--rank-color': color,
    '--rank-accent': accent,
  } as CSSProperties;

  if (url) {
    return (
      <span
        className={`rank-emblem rank-emblem--${size}${
          shouldSpin ? ' rank-emblem--spinning' : ''
        } ${className}`}
        style={style}
        title={name}
      >
        <img
          src={url}
          alt={name || `Rank ${tier}`}
          draggable={false}
        />
      </span>
    );
  }

  return (
    <span
      className={`rank-emblem rank-emblem--fallback rank-emblem--${size} ${className}`}
      style={style}
      title={name}
    >
      <span className="rank-emblem-fallback-txt">{tier}</span>
    </span>
  );
}