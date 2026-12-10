import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  /** Optional leading icon (e.g. a lucide icon element). */
  icon?: ReactNode;
  title: string;
  description?: string;
  /** Optional action node, typically a Button. */
  action?: ReactNode;
  className?: string;
}

/**
 * EmptyState (REA-8) — the canonical empty surface for tables, lists, and
 * panels. Centered icon + title + description + optional action. All chrome
 * from DS tokens.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-[var(--ds-radius)] border border-dashed bg-card px-6 py-12 text-center',
        className,
      )}
    >
      {icon ? (
        <div className="flex size-10 items-center justify-center rounded-full bg-muted text-[var(--ds-text-muted)] [&>svg]:size-5">
          {icon}
        </div>
      ) : null}
      <div className="flex flex-col gap-1">
        <p className="m-0 font-medium text-foreground">{title}</p>
        {description ? (
          <p className="m-0 max-w-[44ch] text-[length:var(--ds-text-sm)] text-[var(--ds-text-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
