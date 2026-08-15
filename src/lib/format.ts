/** Display helpers. Kept in one place so dates and counts read the same everywhere. */

export const formatNumber = (value: number): string => value.toLocaleString();

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** "3 days ago" / "in 2 hours". Falls back to an absolute date past a month. */
export function formatRelative(value: string | null | undefined): string {
  if (!value) return '—';

  const then = new Date(value).getTime();
  const deltaSeconds = Math.round((then - Date.now()) / 1000);

  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['second', 60],
    ['minute', 60],
    ['hour', 24],
    ['day', 30],
  ];

  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  let amount = deltaSeconds;

  for (const [unit, step] of units) {
    if (Math.abs(amount) < step) return formatter.format(Math.round(amount), unit);
    amount /= step;
  }

  return formatDate(value);
}

/** Turns an ISO date into a short axis tick: "4 Aug". */
export function formatAxisDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export const titleCase = (value: string): string =>
  value.replace(/-/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
