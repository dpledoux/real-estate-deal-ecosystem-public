import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';
import { DEAL_STAGE_IDS, DEAL_STAGE_LABEL, type DealStageId } from './mock-data';

type StageState = 'complete' | 'current' | 'upcoming';

function stateFor(index: number, currentIndex: number): StageState {
  if (index < currentIndex) return 'complete';
  if (index === currentIndex) return 'current';
  return 'upcoming';
}

export interface DealStageTimelineProps {
  current: DealStageId;
  className?: string;
}

/**
 * DealStageTimeline / Stepper (REA-8) — the six-stage deal lifecycle. Each node
 * is complete / current / upcoming, colored by DS tokens (accent for current,
 * success for complete, dim border for upcoming). The connectors fill up to the
 * current stage.
 */
export function DealStageTimeline({ current, className }: DealStageTimelineProps) {
  const currentIndex = DEAL_STAGE_IDS.indexOf(current);

  return (
    <ol
      data-slot="deal-stage-timeline"
      className={cn('flex w-full items-start', className)}
    >
      {DEAL_STAGE_IDS.map((stage, i) => {
        const state = stateFor(i, currentIndex);
        const isLast = i === DEAL_STAGE_IDS.length - 1;
        return (
          <li
            key={stage}
            data-stage={stage}
            data-state={state}
            className={cn('flex flex-1 flex-col items-center gap-2', isLast && 'flex-none')}
          >
            <div className="flex w-full items-center">
              {/* spacer keeps the first node left-aligned with its label */}
              <div className={cn('h-0.5 flex-1', i === 0 ? 'opacity-0' : connectorTone(i <= currentIndex))} />
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full border text-[length:var(--ds-text-xs)] font-semibold',
                  nodeTone(state),
                )}
              >
                {state === 'complete' ? (
                  <Check className="size-3.5" aria-hidden />
                ) : (
                  i + 1
                )}
              </span>
              <div className={cn('h-0.5 flex-1', isLast ? 'opacity-0' : connectorTone(i < currentIndex))} />
            </div>
            <span
              className={cn(
                'text-center text-[length:var(--ds-text-xs)]',
                state === 'upcoming'
                  ? 'text-[var(--ds-text-dim)]'
                  : 'text-foreground',
              )}
            >
              {DEAL_STAGE_LABEL[stage]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function nodeTone(state: StageState): string {
  switch (state) {
    case 'complete':
      return 'border-transparent bg-[var(--ds-success)] text-[var(--ds-accent-fg)]';
    case 'current':
      return 'border-transparent bg-[var(--ds-accent)] text-[var(--ds-accent-fg)]';
    case 'upcoming':
      return 'border-[var(--ds-border)] bg-card text-[var(--ds-text-dim)]';
  }
}

function connectorTone(filled: boolean): string {
  return filled ? 'bg-[var(--ds-success)]' : 'bg-[var(--ds-border)]';
}
