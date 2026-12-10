/**
 * Domain financial formatters (REA-8).
 *
 * Rules:
 *  - null/undefined → em-dash (never "NaN" / "$NaN").
 *  - currency: USD, no cents by default; `compact` → $31.5M style.
 *  - percent / ratio: fixed precision, em-dash on missing.
 *  - These are pure functions (no `new Date()`) so they're TZ-stable in tests.
 */

/** The single em-dash placeholder used for any missing value. */
export const EM_DASH = '—';

function isMissing(value: number | null | undefined): value is null | undefined {
  return value === null || value === undefined || Number.isNaN(value);
}

export interface MoneyOptions {
  /** Render as $31.5M / $982.6K instead of the full grouped figure. */
  compact?: boolean;
}

/** Format whole-dollar USD. Missing → em-dash. Negatives keep the sign. */
export function formatMoney(
  value: number | null | undefined,
  options: MoneyOptions = {},
): string {
  if (isMissing(value)) return EM_DASH;

  if (options.compact) {
    const sign = value < 0 ? '-' : '';
    const abs = Math.abs(value);
    if (abs >= 1_000_000_000) return `${sign}$${trim(abs / 1_000_000_000)}B`;
    if (abs >= 1_000_000) return `${sign}$${trim(abs / 1_000_000)}M`;
    if (abs >= 1_000) return `${sign}$${trim(abs / 1_000)}K`;
    return `${sign}$${abs}`;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

/** One-decimal compact helper, dropping a trailing ".0". */
function trim(n: number): string {
  return n
    .toFixed(1)
    .replace(/\.0$/, '');
}

/** Format a percent number (e.g. 6.95 → "6.95%"). Missing → em-dash. */
export function formatPercent(
  value: number | null | undefined,
  fractionDigits = 2,
): string {
  if (isMissing(value)) return EM_DASH;
  return `${value.toFixed(fractionDigits)}%`;
}

/** Format a ratio like DSCR (e.g. 1.42 → "1.42x"). Missing → em-dash. */
export function formatRatio(
  value: number | null | undefined,
  fractionDigits = 2,
): string {
  if (isMissing(value)) return EM_DASH;
  return `${value.toFixed(fractionDigits)}x`;
}

/** True when a numeric value should render with the negative tone. */
export function isNegative(value: number | null | undefined): boolean {
  return !isMissing(value) && value < 0;
}

/** Two-letter initials from a name; "?" when empty. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return '?';
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1] ?? first;
  return ((first[0] ?? '') + (last[0] ?? '')).toUpperCase();
}
