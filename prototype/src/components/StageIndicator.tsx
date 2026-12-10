import { usePersona } from '@/context/PersonaContext';
import { type Stage } from '@/schemas/Document';

// All deal stages in order — exhaustive; if Stage enum changes, update here
const STAGE_ORDER: Stage[] = [
  'sourcing', 'loi', 'dd', 'closing', 'asset-mgmt', 'exit',
];

const STAGE_LABELS: Record<Stage, string> = {
  'sourcing':   'Sourcing',
  'loi':        'LOI',
  'dd':         'DD',
  'closing':    'Closing',
  'asset-mgmt': 'Asset Mgmt',
  'exit':       'Exit',
};

// Persona → CSS token for the active stage highlight
const PERSONA_COLOR_VAR: Record<string, string> = {
  sponsor:  '--color-sponsor',
  lp:       '--color-investor',
  broker:   '--color-broker',
  lender:   '--color-lender',
  attorney: '--color-attorney',
  title:    '--color-title',
};

interface StageIndicatorProps {
  currentStage: Stage;
}

export function StageIndicator({ currentStage }: StageIndicatorProps) {
  const { viewer } = usePersona();
  const activeColorVar = PERSONA_COLOR_VAR[viewer.role] ?? '--color-accent';
  const currentIdx = STAGE_ORDER.indexOf(currentStage);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--spacing-xs)',
        flexWrap: 'wrap',
      }}
      role="list"
      aria-label="Deal stage progress"
    >
      {STAGE_ORDER.map((stage, idx) => {
        const isActive = stage === currentStage;
        const isComplete = idx < currentIdx;
        const isFuture = idx > currentIdx;

        return (
          <div
            key={stage}
            style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)' }}
          >
            <div
              role="listitem"
              aria-current={isActive ? 'step' : undefined}
              style={{
                padding: '2px var(--spacing-sm)',
                borderRadius: 'var(--radius-xs)',
                fontSize: '12px',
                fontWeight: isActive ? '700' : '500',
                background: isActive
                  ? `var(${activeColorVar})`
                  : isComplete
                  ? 'var(--color-surface-3)'
                  : 'transparent',
                color: isActive
                  ? 'var(--color-bg)'
                  : isComplete
                  ? 'var(--color-text-muted)'
                  : isFuture
                  ? 'var(--color-text-dim)'
                  : 'var(--color-text-dim)',
                border: isActive
                  ? `1px solid var(${activeColorVar})`
                  : isComplete
                  ? '1px solid var(--color-surface-3)'
                  : '1px solid var(--color-border-soft)',
                transition: `background var(--duration-fast)`,
              }}
            >
              {STAGE_LABELS[stage]}
            </div>
            {idx < STAGE_ORDER.length - 1 && (
              <span
                aria-hidden="true"
                style={{
                  color: 'var(--color-border)',
                  fontSize: '10px',
                }}
              >
                ›
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
