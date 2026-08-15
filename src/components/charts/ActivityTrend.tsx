import { useMemo, useState } from 'react';
import { formatAxisDate } from '../../lib/format';
import { EmptyState } from '../ui';
import { niceMax, useChartWidth } from './useChartWidth';

interface Point {
  date: string;
  submitted: number;
  total: number;
}

/**
 * Applications submitted per day.
 *
 * **Single series by design.** The chart's identity is carried by its title,
 * so there is no legend and no categorical palette to validate — the one
 * failure mode this form has is a second y-axis, which it does not have.
 * "Jobs reviewed" is shown as a recessive context band rather than a peer
 * series: it is the same unit on the same scale, so it needs no second axis.
 *
 * The series colour (Mevron orange-600) measures 2.6:1 on the white card,
 * below the 3:1 mark floor, so the relief rule applies: values are readable
 * from the hover tooltip and from the activity table on the same page.
 */
export function ActivityTrend({ data, height = 210 }: { data: Point[]; height?: number }) {
  const { ref, width } = useChartWidth();
  const [hover, setHover] = useState<number | null>(null);

  const pad = { top: 14, right: 14, bottom: 26, left: 34 };
  const plotWidth = Math.max(1, width - pad.left - pad.right);
  const plotHeight = Math.max(1, height - pad.top - pad.bottom);

  const max = useMemo(
    () => niceMax(Math.max(1, ...data.map((point) => Math.max(point.total, point.submitted)))),
    [data],
  );

  const hasActivity = data.some((point) => point.total > 0);

  const x = (index: number) =>
    pad.left + (data.length <= 1 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth);
  const y = (value: number) => pad.top + plotHeight - (value / max) * plotHeight;

  const linePath = data.map((point, index) => `${index ? 'L' : 'M'}${x(index)},${y(point.submitted)}`).join(' ');
  const areaPath = data.length
    ? `${linePath} L${x(data.length - 1)},${pad.top + plotHeight} L${x(0)},${pad.top + plotHeight} Z`
    : '';
  const contextPath = data
    .map((point, index) => `${index ? 'L' : 'M'}${x(index)},${y(point.total)}`)
    .join(' ');

  // Roughly five ticks, always including the last day.
  const tickEvery = Math.max(1, Math.round(data.length / 5));
  const gridValues = [0, max / 2, max];

  const active = hover !== null ? data[hover] : null;

  if (!hasActivity) {
    return (
      <div ref={ref}>
        <EmptyState
          title="No activity yet"
          body="Once the extension completes its first run, your daily application volume shows up here."
        />
      </div>
    );
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`Applications submitted per day over the last ${data.length} days`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const offset = event.clientX - bounds.left - pad.left;
          const index = Math.round((offset / plotWidth) * (data.length - 1));
          setHover(Math.max(0, Math.min(data.length - 1, index)));
        }}
      >
        {/* Recessive gridlines and value axis */}
        {gridValues.map((value) => (
          <g key={value}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(value)}
              y2={y(value)}
              stroke="var(--viz-grid)"
              strokeWidth={1}
            />
            <text
              x={pad.left - 7}
              y={y(value) + 3.5}
              textAnchor="end"
              fontSize={10}
              fill="var(--viz-muted)"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {Math.round(value)}
            </text>
          </g>
        ))}

        {/* Context band: jobs reviewed. Same unit, same scale — a hairline, not a peer series. */}
        <path d={contextPath} fill="none" stroke="var(--viz-axis)" strokeWidth={1.5} strokeDasharray="3 3" />

        <path d={areaPath} fill="var(--viz-series-1-fill)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--viz-series-1)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Date ticks */}
        {data.map((point, index) =>
          index % tickEvery === 0 || index === data.length - 1 ? (
            <text
              key={point.date}
              x={x(index)}
              y={height - 8}
              textAnchor={index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'middle'}
              fontSize={10}
              fill="var(--viz-muted)"
            >
              {formatAxisDate(point.date)}
            </text>
          ) : null,
        )}

        {/* Crosshair */}
        {active ? (
          <g>
            <line
              x1={x(hover!)}
              x2={x(hover!)}
              y1={pad.top}
              y2={pad.top + plotHeight}
              stroke="var(--viz-axis)"
              strokeWidth={1}
            />
            {/* 2px surface ring keeps the marker legible over the fill */}
            <circle cx={x(hover!)} cy={y(active.submitted)} r={5} fill="var(--viz-surface)" />
            <circle
              cx={x(hover!)}
              cy={y(active.submitted)}
              r={4}
              fill="var(--viz-series-1)"
              stroke="var(--viz-surface)"
              strokeWidth={2}
            />
          </g>
        ) : null}
      </svg>

      {active ? (
        <div
          role="status"
          style={{
            position: 'absolute',
            left: Math.min(Math.max(x(hover!) - 68, 0), Math.max(0, width - 140)),
            top: 0,
            pointerEvents: 'none',
            background: 'var(--surface-inverse)',
            color: 'var(--text-on-dark)',
            borderRadius: 'var(--radius-md)',
            padding: '8px 11px',
            fontSize: 11.5,
            lineHeight: 1.5,
            boxShadow: 'var(--shadow-md)',
            minWidth: 128,
          }}
        >
          <div style={{ fontWeight: 700, fontFamily: 'var(--font-brand)', marginBottom: 3 }}>
            {formatAxisDate(active.date)}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14 }}>
            <span style={{ color: 'var(--mv-ink-300)' }}>Submitted</span>
            <span className="mv-numeric" style={{ fontWeight: 600 }}>
              {active.submitted}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14 }}>
            <span style={{ color: 'var(--mv-ink-300)' }}>Reviewed</span>
            <span className="mv-numeric" style={{ fontWeight: 600 }}>
              {active.total}
            </span>
          </div>
        </div>
      ) : null}

      <div
        style={{
          display: 'flex',
          gap: 16,
          marginTop: 6,
          fontSize: 11.5,
          color: 'var(--text-subtle)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span
            aria-hidden="true"
            style={{ width: 14, height: 2, background: 'var(--viz-series-1)', borderRadius: 2 }}
          />
          Submitted
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span
            aria-hidden="true"
            style={{
              width: 14,
              height: 0,
              borderTop: '1.5px dashed var(--viz-axis)',
            }}
          />
          Jobs reviewed
        </span>
      </div>
    </div>
  );
}
