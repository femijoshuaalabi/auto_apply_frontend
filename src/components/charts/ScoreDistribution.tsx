import { useState } from 'react';
import { EmptyState } from '../ui';
import { niceMax, useChartWidth } from './useChartWidth';

interface Bucket {
  floor: number;
  count: number;
}

/**
 * How the AI scored the jobs it looked at, in bands of ten.
 *
 * **One series, one hue.** The bands are ordinal, but Mevron's orange ramp has
 * no step light enough to clear the 2:1 floor on a white surface at the pale
 * end, so the order is carried by the x-axis instead of by a lightness ramp —
 * which is where the reader looks for it anyway. Colouring each bar by its own
 * value would spend the identity channel re-encoding what bar height shows.
 *
 * The `threshold` marker is the point of the chart: it shows whether the
 * minimum-match-score setting is cutting in the right place, which no stat
 * tile can convey.
 */
export function ScoreDistribution({
  buckets,
  threshold,
  height = 190,
}: {
  buckets: Bucket[];
  threshold?: number;
  height?: number;
}) {
  const { ref, width } = useChartWidth();
  const [hover, setHover] = useState<number | null>(null);

  const pad = { top: 16, right: 12, bottom: 26, left: 32 };
  const plotWidth = Math.max(1, width - pad.left - pad.right);
  const plotHeight = Math.max(1, height - pad.top - pad.bottom);

  const total = buckets.reduce((sum, bucket) => sum + bucket.count, 0);
  const max = niceMax(Math.max(1, ...buckets.map((bucket) => bucket.count)));

  // 2px of surface between adjacent bars, per the mark spec.
  const slot = plotWidth / buckets.length;
  const barWidth = Math.max(6, slot - 4);

  if (!total) {
    return (
      <div ref={ref}>
        <EmptyState
          title="No scored jobs yet"
          body="Every job the extension evaluates gets a 0-100 fit score. They'll show up here once a run completes."
        />
      </div>
    );
  }

  const thresholdX =
    threshold !== undefined ? pad.left + (Math.min(100, Math.max(0, threshold)) / 100) * plotWidth : null;

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label="Distribution of AI match scores across evaluated jobs"
      >
        {[0, max / 2, max].map((value) => (
          <g key={value}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={pad.top + plotHeight - (value / max) * plotHeight}
              y2={pad.top + plotHeight - (value / max) * plotHeight}
              stroke="var(--viz-grid)"
              strokeWidth={1}
            />
            <text
              x={pad.left - 7}
              y={pad.top + plotHeight - (value / max) * plotHeight + 3.5}
              textAnchor="end"
              fontSize={10}
              fill="var(--viz-muted)"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {Math.round(value)}
            </text>
          </g>
        ))}

        {buckets.map((bucket, index) => {
          const barHeight = (bucket.count / max) * plotHeight;
          const barX = pad.left + index * slot + (slot - barWidth) / 2;
          const barY = pad.top + plotHeight - barHeight;
          const dim = threshold !== undefined && bucket.floor + 10 <= threshold;

          return (
            <g
              key={bucket.floor}
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover(null)}
            >
              {/* Full-height hit target — bigger than the mark, per the interaction spec. */}
              <rect
                x={pad.left + index * slot}
                y={pad.top}
                width={slot}
                height={plotHeight}
                fill="transparent"
              />
              {bucket.count > 0 ? (
                <rect
                  x={barX}
                  y={barY}
                  width={barWidth}
                  height={Math.max(2, barHeight)}
                  rx={4}
                  fill="var(--viz-series-1)"
                  // Below the cut-off the bars are context, not the story.
                  opacity={dim ? 0.32 : hover === null || hover === index ? 1 : 0.55}
                />
              ) : null}
            </g>
          );
        })}

        {/* Threshold marker */}
        {thresholdX !== null ? (
          <g>
            <line
              x1={thresholdX}
              x2={thresholdX}
              y1={pad.top - 6}
              y2={pad.top + plotHeight}
              stroke="var(--mv-black)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <text
              x={Math.min(thresholdX + 5, width - pad.right - 62)}
              y={pad.top - 4}
              fontSize={10}
              fontWeight={600}
              fill="var(--text-strong)"
            >
              cut-off {threshold}
            </text>
          </g>
        ) : null}

        {/* Axis ticks every other bucket to avoid crowding */}
        {buckets.map((bucket, index) =>
          index % 2 === 0 ? (
            <text
              key={bucket.floor}
              x={pad.left + index * slot + slot / 2}
              y={height - 8}
              textAnchor="middle"
              fontSize={10}
              fill="var(--viz-muted)"
            >
              {bucket.floor}
            </text>
          ) : null,
        )}
      </svg>

      {hover !== null && buckets[hover] ? (
        <div
          role="status"
          style={{
            position: 'absolute',
            left: Math.min(Math.max(pad.left + hover * slot - 40, 0), Math.max(0, width - 132)),
            top: 0,
            pointerEvents: 'none',
            background: 'var(--surface-inverse)',
            color: 'var(--text-on-dark)',
            borderRadius: 'var(--radius-md)',
            padding: '7px 11px',
            fontSize: 11.5,
            lineHeight: 1.45,
            boxShadow: 'var(--shadow-md)',
            whiteSpace: 'nowrap',
          }}
        >
          <div style={{ fontWeight: 700, fontFamily: 'var(--font-brand)' }}>
            {buckets[hover].floor}–{buckets[hover].floor + 9}% fit
          </div>
          <div className="mv-numeric" style={{ color: 'var(--mv-ink-300)' }}>
            {buckets[hover].count} job{buckets[hover].count === 1 ? '' : 's'}
          </div>
        </div>
      ) : null}

      <div style={{ marginTop: 6, fontSize: 11.5, color: 'var(--text-subtle)' }}>
        AI fit score · {total} job{total === 1 ? '' : 's'} evaluated
      </div>
    </div>
  );
}
