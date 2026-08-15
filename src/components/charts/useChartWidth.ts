import { useEffect, useRef, useState } from 'react';

/**
 * Measures a container so SVG charts can be laid out in real pixels.
 *
 * Charts are drawn at their true width rather than scaled with
 * `preserveAspectRatio` — stretching an SVG distorts stroke widths and text,
 * which is exactly what the 2px mark specs are trying to control.
 */
export function useChartWidth(fallback = 640) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next > 0) setWidth(next);
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}

/**
 * Rounds an axis maximum up to a friendly tick value.
 *
 * The result is always **even**, because both charts label gridlines at 0,
 * max/2 and max. An odd maximum puts the midpoint on a half — the line renders
 * at 4.5 while the label rounds to "5", so the axis quietly lies about where
 * the data sits.
 */
export function niceMax(value: number): number {
  const target = Math.max(2, Math.ceil(value));
  const magnitude = 10 ** Math.floor(Math.log10(target));

  for (const multiplier of [1, 2, 4, 5, 6, 8, 10]) {
    const candidate = multiplier * magnitude;
    if (candidate >= target && candidate % 2 === 0) return candidate;
  }

  return 10 * magnitude;
}
