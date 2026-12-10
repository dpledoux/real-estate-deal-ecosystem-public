/**
 * LenderConditions — pre-funding loan conditions.
 *
 * Lender sees full list + update buttons.
 * Sponsor/Attorney see read-only list.
 * Title/Broker see nothing (projection returns empty array — component
 * renders a no-access card).
 *
 * ── DS conformance (REA-60) ──────────────────────────────────────────────────
 * Chrome is built on `@rede/design-system` primitives (Card / Badge / Button /
 * EmptyState). Status pills carry DS semantic tones; the blocking banner is a
 * token-styled role="alert" surface (the DS has no Alert primitive yet). No
 * hex / raw-px design literals remain.
 */
import { useState, useEffect } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  type BadgeTone,
} from '@rede/design-system';
import {
  type LenderCondition,
  type LenderConditionStatus,
} from '@/schemas/Closing';

// ── Status config ─────────────────────────────────────────────────────────────

interface StatusConfig {
  icon: string;
  label: string;
  tone: BadgeTone;
}

const STATUS_CONFIG: Record<LenderConditionStatus, StatusConfig> = {
  outstanding: { icon: '☐', label: 'Outstanding', tone: 'danger' },
  satisfied: { icon: '☑', label: 'Satisfied', tone: 'success' },
  waived: { icon: '○', label: 'Waived', tone: 'warn' },
};

const ALL_STATUSES: LenderConditionStatus[] = ['outstanding', 'satisfied', 'waived'];

function ConditionStatusBadge({ status }: { status: LenderConditionStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <Badge tone={cfg.tone}>
      <span aria-hidden="true">{cfg.icon}</span>
      {cfg.label}
    </Badge>
  );
}

// ── Condition row ─────────────────────────────────────────────────────────────

interface ConditionRowProps {
  condition: LenderCondition;
  canUpdate: boolean;
  onStatusChange: (id: string, status: LenderConditionStatus) => void;
}

function ConditionRow({ condition, canUpdate, onStatusChange }: ConditionRowProps) {
  const [expanded, setExpanded] = useState(false);
  const interactive = Boolean(condition.evidence) || canUpdate;

  return (
    <div
      style={{
        borderBottom: '1px solid var(--color-border)',
        background:
          condition.status === 'outstanding' && !condition.waived
            ? 'var(--color-surface-2)'
            : 'transparent',
      }}
    >
      {/* Main row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '28px 1fr 100px',
          alignItems: 'center',
          gap: 'var(--spacing-sm)',
          padding: 'var(--spacing-sm) var(--spacing-md)',
          cursor: interactive ? 'pointer' : 'default',
        }}
        onClick={() => {
          if (interactive) setExpanded((e) => !e);
        }}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && interactive) {
            setExpanded((ex) => !ex);
          }
        }}
        aria-expanded={interactive ? expanded : undefined}
      >
        <span
          style={{
            fontSize: 'var(--font-size-2xs)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-text-dim)',
            textAlign: 'center',
          }}
        >
          {condition.conditionNumber}
        </span>

        <span
          style={{
            fontSize: 'var(--font-size-base)',
            color: 'var(--color-text)',
            lineHeight: 1.4,
          }}
        >
          {condition.description}
        </span>

        <ConditionStatusBadge status={condition.status} />
      </div>

      {/* Expanded detail */}
      {expanded && interactive && (
        <div
          style={{
            padding: 'var(--spacing-sm) var(--spacing-md) var(--spacing-md) var(--space-10)',
            background: 'var(--color-surface-2)',
            borderTop: '1px solid var(--color-border)',
          }}
        >
          {condition.evidence && (
            <p
              style={{
                margin: '0 0 var(--spacing-sm)',
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-text-muted)',
                lineHeight: 1.5,
              }}
            >
              <strong>Evidence: </strong>
              {condition.evidence}
            </p>
          )}

          {canUpdate && (
            <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: 'var(--font-size-2xs)',
                  fontWeight: 'var(--font-weight-semibold)',
                  color: 'var(--color-text-dim)',
                  alignSelf: 'center',
                }}
              >
                Update:
              </span>
              {ALL_STATUSES.map((s) => {
                const cfg = STATUS_CONFIG[s];
                const isActive = condition.status === s;
                return (
                  <Button
                    key={s}
                    type="button"
                    variant={isActive ? 'secondary' : 'outline'}
                    size="xs"
                    aria-pressed={isActive}
                    onClick={(e) => {
                      e.stopPropagation();
                      onStatusChange(condition.id, s);
                    }}
                  >
                    {cfg.icon} {cfg.label}
                  </Button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface LenderConditionsProps {
  conditions: LenderCondition[];
  canUpdateConditions: boolean;
}

export function LenderConditions({
  conditions,
  canUpdateConditions,
}: LenderConditionsProps) {
  const [localConditions, setLocalConditions] = useState<LenderCondition[]>(conditions);

  // Sync local state when persona changes (parent re-renders with new filtered conditions)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: reset editable copy when the persona-filtered prop changes (prototype; refactor to derive-on-render later)
    setLocalConditions(conditions);
  }, [conditions]);

  const handleStatusChange = (id: string, status: LenderConditionStatus) => {
    setLocalConditions((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status } : c)),
    );
  };

  const hasOutstanding = localConditions.some(
    (c) => c.status === 'outstanding' && !c.waived,
  );
  const satisfiedCount = localConditions.filter(
    (c) => c.status === 'satisfied' || c.waived,
  ).length;
  const totalCount = localConditions.length;

  if (conditions.length === 0) {
    return <EmptyState title="Lender conditions are not visible for your role." />;
  }

  return (
    <Card className="gap-0 overflow-hidden py-0">
      {/* Header */}
      <CardHeader style={styles.header}>
        <h3 data-slot="card-title" style={styles.title}>
          Lender Conditions
        </h3>
        <span style={styles.countText}>
          {satisfiedCount} / {totalCount} satisfied
        </span>
      </CardHeader>

      <CardContent style={styles.body}>
        {/* Blocking banner */}
        {hasOutstanding && (
          <div style={styles.banner} role="alert">
            <span aria-hidden="true">&#9888;</span>
            Closing cannot proceed until all lender conditions are satisfied.
          </div>
        )}

        {/* Column headers */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '28px 1fr 100px',
            gap: 'var(--spacing-sm)',
            padding: 'var(--spacing-xs) var(--spacing-md)',
            background: 'var(--color-surface-2)',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          {['#', 'Condition', 'Status'].map((h) => (
            <span
              key={h}
              style={{
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-bold)',
                letterSpacing: 'var(--letter-spacing-caps)',
                textTransform: 'uppercase' as const,
                color: 'var(--color-text-dim)',
              }}
            >
              {h}
            </span>
          ))}
        </div>

        {/* Condition rows */}
        {localConditions.map((c) => (
          <ConditionRow
            key={c.id}
            condition={c}
            canUpdate={canUpdateConditions}
            onStatusChange={handleStatusChange}
          />
        ))}
      </CardContent>
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  header: {
    display: 'flex',
    flexDirection: 'row' as const,
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 'var(--spacing-md)',
    borderBottom: '1px solid var(--color-border)',
  },
  title: {
    fontSize: 'var(--font-size-md)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: 0,
  },
  countText: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-muted)',
  },
  body: {
    padding: 0,
  },
  banner: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'color-mix(in srgb, var(--color-danger) 15%, transparent)',
    borderBottom: '1px solid color-mix(in srgb, var(--color-danger) 28%, transparent)',
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-danger)',
  },
} as const;
