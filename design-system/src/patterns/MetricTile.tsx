import { cn } from '@/lib/utils';
import { MoneyFigure, type MoneyFigureProps } from './MoneyFigure';

export interface MetricTileProps {
  /** Short label, e.g. "Cap Rate", "IRR", "NOI", "DSCR". */
  label: string;
  value: number | null | undefined;
  kind?: MoneyFigureProps['kind'];
  compact?: boolean;
  fractionDigits?: number;
  /** Optional secondary caption under the figure. */
  hint?: string;
  className?: string;
}

/**
 * MetricTile / KPI stat (REA-8) — a labelled financial figure built on
 * MoneyFigure. Missing values render an em-dash automatically. No surface chrome
 * of its own beyond DS tokens; sits inside a Card or grid.
 */
export function MetricTile({
  label,
  value,
  kind = 'money',
  compact,
  fractionDigits,
  hint,
  className,
}: MetricTileProps) {
  return (
    <div data-slot="metric-tile" className={cn('flex flex-col gap-1', className)}>
      <span className="text-[length:var(--ds-text-xs)] tracking-[var(--ds-tracking-wide)] text-[var(--ds-text-muted)] uppercase">
        {label}
      </span>
      <MoneyFigure
        value={value}
        kind={kind}
        compact={compact}
        fractionDigits={fractionDigits}
        className="text-[length:var(--ds-text-lg)] font-semibold"
      />
      {hint ? (
        <span className="text-[length:var(--ds-text-xs)] text-[var(--ds-text-dim)]">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
