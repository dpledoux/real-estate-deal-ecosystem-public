import { cn } from '@/lib/utils';
import {
  EM_DASH,
  formatMoney,
  formatPercent,
  formatRatio,
  isNegative,
  type MoneyOptions,
} from './format';

type FigureKind = 'money' | 'percent' | 'ratio';

export interface MoneyFigureProps {
  value: number | null | undefined;
  /** money (default) → $; percent → %; ratio → x (e.g. DSCR). */
  kind?: FigureKind | undefined;
  /** compact money formatting ($31.5M). Ignored for percent/ratio. */
  compact?: boolean | undefined;
  /** fraction digits for percent/ratio. */
  fractionDigits?: number | undefined;
  className?: string | undefined;
}

/**
 * Monospaced financial figure (REA-8). Renders tabular numerals so columns of
 * money/percent/ratio line up. Missing values render an em-dash (never NaN);
 * negatives pick up the danger tone via a DS token.
 */
export function MoneyFigure({
  value,
  kind = 'money',
  compact,
  fractionDigits,
  className,
}: MoneyFigureProps) {
  let text: string;
  if (kind === 'percent') {
    text = formatPercent(value, fractionDigits);
  } else if (kind === 'ratio') {
    text = formatRatio(value, fractionDigits);
  } else {
    const opts: MoneyOptions = { compact: Boolean(compact) };
    text = formatMoney(value, opts);
  }

  const negative = isNegative(value);
  const missing = text === EM_DASH;

  return (
    <span
      data-slot="money-figure"
      data-negative={negative ? 'true' : undefined}
      data-missing={missing ? 'true' : undefined}
      className={cn(
        'font-mono tabular-nums',
        negative && 'text-[var(--ds-danger)]',
        missing && 'text-[var(--ds-text-dim)]',
        className,
      )}
    >
      {text}
    </span>
  );
}
