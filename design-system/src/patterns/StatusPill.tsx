import { Badge, type BadgeTone } from '@/ui/badge';
import { cn } from '@/lib/utils';
import { DEAL_STATUS_LABEL, type DealStatus } from './mock-data';

/** Maps a domain deal status to a semantic Badge tone (DS-token driven). */
const STATUS_TONE: Partial<Record<DealStatus, BadgeTone>> = {
  'on-track': 'success',
  'at-risk': 'warn',
  blocked: 'danger',
  closed: 'info',
  // draft intentionally absent — Badge defaults tone to 'none' when undefined
};

export interface StatusPillProps {
  status: DealStatus;
  className?: string;
}

/**
 * StatusPill (REA-8) — deal lifecycle status as a tinted Badge. Color comes
 * entirely from `--ds-*` semantic tokens so it flips with the theme.
 */
export function StatusPill({ status, className }: StatusPillProps) {
  const tone = STATUS_TONE[status];

  return (
    <Badge
      data-slot="status-pill"
      data-status={status}
      variant={status === 'draft' ? 'secondary' : 'outline'}
      tone={tone}
      className={cn(className)}
    >
      {DEAL_STATUS_LABEL[status]}
    </Badge>
  );
}
