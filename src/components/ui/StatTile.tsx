import type { ReactNode } from 'react';
import { Card } from './index';

/**
 * A headline number.
 *
 * Per the data-viz method, a single magnitude with no comparison is a stat
 * tile, not a chart — plotting one number is strictly worse than printing it.
 * The optional `meter` adds a progress bar for the "x of y used" tiles.
 */
export function StatTile({
  label,
  value,
  hint,
  accent,
  meter,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  /** Colour for the figure. Defaults to primary ink. */
  accent?: string;
  meter?: { current: number; total: number };
  icon?: ReactNode;
}) {
  const percent = meter && meter.total > 0
    ? Math.min(100, Math.round((meter.current / meter.total) * 100))
    : null;

  return (
    <Card padding={17}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <span className="mv-eyebrow">{label}</span>
        {icon ? <span style={{ color: 'var(--text-disabled)' }}>{icon}</span> : null}
      </div>

      <div
        className="mv-numeric"
        style={{
          fontSize: 27,
          fontWeight: 700,
          lineHeight: 1.15,
          marginTop: 8,
          color: accent ?? 'var(--text-strong)',
        }}
      >
        {value}
      </div>

      {percent !== null ? (
        <div style={{ marginTop: 10 }}>
          <div
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${label}: ${percent}% used`}
            style={{
              height: 6,
              borderRadius: 'var(--radius-pill)',
              background: 'var(--surface-sunken)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${percent}%`,
                height: '100%',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--mv-orange)',
                transition: 'width var(--dur-slow, 280ms) var(--ease-out)',
              }}
            />
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 6,
              fontSize: 11,
              color: 'var(--text-subtle)',
            }}
          >
            <span>{hint}</span>
            <span className="mv-numeric">{percent}%</span>
          </div>
        </div>
      ) : hint ? (
        <div style={{ fontSize: 11.5, color: 'var(--text-subtle)', marginTop: 6 }}>{hint}</div>
      ) : null}
    </Card>
  );
}

/** Responsive row of tiles — collapses to one column on phones via `.mv-autogrid`. */
export function StatGrid({ children, min = 200 }: { children: ReactNode; min?: number }) {
  return (
    <div
      className="mv-autogrid"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`,
        gap: 14,
      }}
    >
      {children}
    </div>
  );
}
