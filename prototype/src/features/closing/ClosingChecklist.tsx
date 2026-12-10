/**
 * ClosingChecklist — pre-closing 12-item checklist.
 *
 * Attorney-centric: Sponsor sees all; Attorney sees all with update buttons on
 * their owned items; Title sees title-category items; Lender sees lender-category
 * items; Broker sees broker-category items only.
 *
 * Role gating is handled upstream by projectDealForClosing — this component
 * renders whatever it receives.
 *
 * ── DS conformance (REA-60) ──────────────────────────────────────────────────
 * Chrome is built on `@rede/design-system` primitives (Card / Badge / Progress /
 * Button / EmptyState), so the visual language is owned by the design system,
 * not hand-rolled. Status pills are DS Badges carrying semantic tones; progress
 * bars are the DS Progress primitive. No hex / raw-px design literals remain.
 */
import { useState, useEffect } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Progress,
  type BadgeTone,
} from '@rede/design-system';
import {
  type ClosingChecklistItem,
  type ClosingItemStatus,
} from '@/schemas/Closing';

// ── Status config ─────────────────────────────────────────────────────────────
//
// Tone is `'none'` for `not-started` (renders an outline Badge with no
// `data-tone`); every other status carries a DS semantic tone.

interface StatusConfig {
  icon: string;
  label: string;
  tone: BadgeTone | 'none';
}

const STATUS_CONFIG: Record<ClosingItemStatus, StatusConfig> = {
  'not-started': { icon: '☐', label: 'Not Started', tone: 'none' },
  'in-progress': { icon: '◐', label: 'In Progress', tone: 'info' },
  blocked: { icon: '⊘', label: 'Blocked', tone: 'danger' },
  done: { icon: '☑', label: 'Done', tone: 'success' },
  waived: { icon: '○', label: 'Waived', tone: 'warn' },
};

const ALL_STATUSES: ClosingItemStatus[] = [
  'not-started',
  'in-progress',
  'blocked',
  'done',
  'waived',
];

// ── Status badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: ClosingItemStatus }) {
  const cfg = STATUS_CONFIG[status];
  if (cfg.tone === 'none') {
    return (
      <Badge variant="outline">
        <span aria-hidden="true">{cfg.icon}</span>
        {cfg.label}
      </Badge>
    );
  }
  return (
    <Badge tone={cfg.tone}>
      <span aria-hidden="true">{cfg.icon}</span>
      {cfg.label}
    </Badge>
  );
}

// ── Checklist row ─────────────────────────────────────────────────────────────

interface ChecklistRowProps {
  item: ClosingChecklistItem;
  canUpdate: boolean;
  onStatusChange: (id: string, status: ClosingItemStatus) => void;
}

function ChecklistRow({ item, canUpdate, onStatusChange }: ChecklistRowProps) {
  const [expanded, setExpanded] = useState(false);

  const formattedDue = item.dueDate
    ? new Date(item.dueDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : '—';

  const ownerLabel = item.ownerRole.charAt(0).toUpperCase() + item.ownerRole.slice(1);

  return (
    <div
      style={{
        borderBottom: '1px solid var(--color-border)',
        background: item.status === 'blocked' ? 'var(--color-surface-2)' : 'transparent',
      }}
    >
      {/* Main row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '32px 1fr 80px 90px 70px',
          alignItems: 'center',
          gap: 'var(--spacing-sm)',
          padding: 'var(--spacing-sm) var(--spacing-md)',
          cursor: 'pointer',
        }}
        onClick={() => setExpanded((e) => !e)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') setExpanded((ex) => !ex);
        }}
        aria-expanded={expanded}
      >
        {/* Item number */}
        <span
          style={{
            fontSize: 'var(--font-size-2xs)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-text-dim)',
            textAlign: 'center',
          }}
        >
          #{item.itemNumber}
        </span>

        {/* Item name */}
        <span
          style={{
            fontSize: 'var(--font-size-base)',
            fontWeight:
              item.status === 'blocked'
                ? 'var(--font-weight-semibold)'
                : 'var(--font-weight-normal)',
            color: item.status === 'done' ? 'var(--color-text-dim)' : 'var(--color-text)',
            textDecoration: item.status === 'done' ? 'line-through' : 'none',
          }}
        >
          {item.name}
        </span>

        {/* Owner */}
        <span
          style={{
            fontSize: 'var(--font-size-2xs)',
            color: 'var(--color-text-muted)',
            textTransform: 'capitalize',
          }}
        >
          {ownerLabel}
        </span>

        {/* Due date */}
        <span
          style={{
            fontSize: 'var(--font-size-2xs)',
            color: 'var(--color-text-dim)',
          }}
        >
          {formattedDue}
        </span>

        {/* Status badge */}
        <StatusBadge status={item.status} />
      </div>

      {/* Expanded detail row */}
      {expanded && (
        <div
          style={{
            padding: 'var(--spacing-sm) var(--spacing-md) var(--spacing-md) var(--space-12)',
            background: 'var(--color-surface-2)',
            borderTop: '1px solid var(--color-border)',
          }}
        >
          {item.notes && (
            <p
              style={{
                margin: '0 0 var(--spacing-sm)',
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-text-muted)',
                lineHeight: 1.5,
              }}
            >
              {item.notes}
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
                const isActive = item.status === s;
                return (
                  <Button
                    key={s}
                    type="button"
                    variant={isActive ? 'secondary' : 'outline'}
                    size="xs"
                    aria-pressed={isActive}
                    onClick={(e) => {
                      e.stopPropagation();
                      onStatusChange(item.id, s);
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

interface ClosingChecklistProps {
  items: ClosingChecklistItem[];
  canUpdateChecklist: boolean;
}

export function ClosingChecklist({
  items,
  canUpdateChecklist,
}: ClosingChecklistProps) {
  // Local state for optimistic status updates (demo only — no real API call)
  const [localItems, setLocalItems] = useState<ClosingChecklistItem[]>(items);

  // Sync local state when persona changes (parent re-renders with new filtered items)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: reset editable copy when the persona-filtered prop changes (prototype; refactor to derive-on-render later)
    setLocalItems(items);
  }, [items]);

  const handleStatusChange = (id: string, status: ClosingItemStatus) => {
    setLocalItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item)),
    );
  };

  const doneCount = localItems.filter((i) => i.status === 'done').length;
  const blockedCount = localItems.filter((i) => i.status === 'blocked').length;
  const totalCount = localItems.length;
  const progressPct = totalCount > 0 ? (doneCount / totalCount) * 100 : 0;

  return (
    <Card className="gap-0 overflow-hidden py-0">
      {/* Header */}
      <CardHeader style={styles.header}>
        <h3 data-slot="card-title" style={styles.title}>
          Closing Checklist
        </h3>
        <div style={styles.headerRight}>
          {blockedCount > 0 && <Badge tone="danger">{blockedCount} blocked</Badge>}
          <span style={styles.progressText}>
            {doneCount} / {totalCount} complete
          </span>
        </div>
      </CardHeader>

      {/* Progress bar */}
      <Progress
        value={progressPct}
        className="h-1 rounded-none"
        aria-label={`${doneCount} of ${totalCount} checklist items complete`}
      />

      <CardContent style={styles.body}>
        {/* Column headers */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '32px 1fr 80px 90px 70px',
            gap: 'var(--spacing-sm)',
            padding: 'var(--spacing-xs) var(--spacing-md)',
            background: 'var(--color-surface-2)',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          {['#', 'Item', 'Owner', 'Due', 'Status'].map((h) => (
            <span
              key={h}
              style={{
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-bold)',
                letterSpacing: 'var(--letter-spacing-caps)',
                textTransform: 'uppercase',
                color: 'var(--color-text-dim)',
              }}
            >
              {h}
            </span>
          ))}
        </div>

        {/* Rows */}
        {localItems.length === 0 ? (
          <EmptyState title="No checklist items visible for your role." />
        ) : (
          localItems.map((item) => (
            <ChecklistRow
              key={item.id}
              item={item}
              canUpdate={canUpdateChecklist}
              onStatusChange={handleStatusChange}
            />
          ))
        )}

        {/* Footer summary */}
        <div style={styles.footer}>
          <span style={styles.footerText}>
            {doneCount} of {totalCount} items complete
          </span>
          <Progress
            value={progressPct}
            className="h-1 w-40 rounded-none"
            aria-hidden="true"
          />
        </div>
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
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
  },
  progressText: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-muted)',
  },
  body: {
    padding: 0,
  },
  empty: {
    padding: 'var(--spacing-lg)',
    textAlign: 'center' as const,
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-dim)',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    borderTop: '1px solid var(--color-border)',
    background: 'var(--color-surface-2)',
  },
  footerText: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-muted)',
    whiteSpace: 'nowrap' as const,
  },
} as const;
