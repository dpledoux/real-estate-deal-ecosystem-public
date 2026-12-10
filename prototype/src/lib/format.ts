/**
 * Domain financial formatters — ported from design-system for standalone use.
 *
 * Rules:
 *  - null/undefined → em-dash (never "NaN" / "$NaN").
 *  - currency: USD, no cents by default; compact → $31.5M style.
 *  - percent / ratio: fixed precision, em-dash on missing.
 *  - Pure functions, TZ-stable in tests.
 */

export const EM_DASH = '—';

function isMissing(value: number | null | undefined): value is null | undefined {
  return value === null || value === undefined || Number.isNaN(value);
}

export interface MoneyOptions {
  compact?: boolean;
}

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

function trim(n: number): string {
  return n.toFixed(1).replace(/\.0$/, '');
}

export function formatPercent(
  value: number | null | undefined,
  fractionDigits = 2,
): string {
  if (isMissing(value)) return EM_DASH;
  return `${value.toFixed(fractionDigits)}%`;
}

export function formatRatio(
  value: number | null | undefined,
  fractionDigits = 2,
): string {
  if (isMissing(value)) return EM_DASH;
  return `${value.toFixed(fractionDigits)}x`;
}

export function isNegative(value: number | null | undefined): boolean {
  return !isMissing(value) && value < 0;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return '?';
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1] ?? first;
  return ((first[0] ?? '') + (last[0] ?? '')).toUpperCase();
}
