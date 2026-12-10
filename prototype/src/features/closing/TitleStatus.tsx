/**
 * TitleStatus — title commitment, exceptions, and clear status.
 *
 * Title: full card + ability to mark exceptions as resolved.
 * Attorney: full card + can approve exceptions.
 * Lender/Sponsor: summary view (title status + exception count).
 * Others: no data passed (projection returns undefined titleCommitment).
 *
 * ── DS conformance (REA-60) ──────────────────────────────────────────────────
 * Chrome is built on `@rede/design-system` primitives (Card / Badge / Button /
 * EmptyState). Exception + commitment status pills carry DS semantic tones. No
 * hex / raw-px design literals remain; semantic colour comes from `--color-*`
 * tokens.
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
  type TitleCommitment,
  type TitleCommitmentStatus,
  type TitleException,
  type TitleExceptionResolvedStatus,
} from '@/schemas/Closing';

// ── Exception resolved status config ─────────────────────────────────────────

interface ExceptionStatusConfig {
  label: string;
  tone: BadgeTone;
}

const EXCEPTION_STATUS_CONFIG: Record<
  TitleExceptionResolvedStatus,
  ExceptionStatusConfig
> = {
  unresolved: { label: 'Unresolved', tone: 'danger' },
  'approved-attorney': { label: 'Approved by Attorney', tone: 'info' },
  'approved-lender': { label: 'Approved by Lender', tone: 'info' },
  waived: { label: 'Waived', tone: 'warn' },
};

const ALL_EXCEPTION_STATUSES: TitleExceptionResolvedStatus[] = [
  'unresolved',
  'approved-attorney',
  'approved-lender',
  'waived',
];

// ── Commitment status config ──────────────────────────────────────────────────

const COMMITMENT_STATUS_CONFIG: Record<
  TitleCommitmentStatus,
  { label: string; tone: BadgeTone }
> = {
  issued: { label: 'Issued', tone: 'info' },
  'exceptions-pending': { label: 'Exceptions Pending', tone: 'danger' },
  clear: { label: 'Clear', tone: 'success' },
};

function ExceptionStatusBadge({
  status,
}: {
  status: TitleExceptionResolvedStatus;
}) {
  const cfg = EXCEPTION_STATUS_CONFIG[status];
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

// ── Exception row ─────────────────────────────────────────────────────────────

interface ExceptionRowProps {
  exception: TitleException;
  canUpdate: boolean;
  onResolvedStatusChange: (
    id: string,
    status: TitleExceptionResolvedStatus,
  ) => void;
}

function ExceptionRow({
  exception,
  canUpdate,
  onResolvedStatusChange,
}: ExceptionRowProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      style={{
        borderBottom: '1px solid var(--color-border)',
        background:
          exception.resolvedStatus === 'unresolved'
            ? 'var(--color-surface-2)'
            : 'transparent',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 'var(--spacing-sm)',
          padding: 'var(--spacing-sm) var(--spacing-md)',
          cursor: canUpdate ? 'pointer' : 'default',
        }}
        onClick={() => {
          if (canUpdate) setExpanded((e) => !e);
        }}
        role={canUpdate ? 'button' : undefined}
        tabIndex={canUpdate ? 0 : undefined}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && canUpdate) {
            setExpanded((ex) => !ex);
          }
        }}
        aria-expanded={canUpdate ? expanded : undefined}
      >
        <span
          style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-text)',
            lineHeight: 1.5,
            flex: 1,
          }}
        >
          {exception.description}
        </span>
        <ExceptionStatusBadge status={exception.resolvedStatus} />
      </div>

      {expanded && canUpdate && (
        <div
          style={{
            padding: 'var(--spacing-sm) var(--spacing-md) var(--spacing-md) var(--spacing-md)',
            background: 'var(--color-surface-2)',
            borderTop: '1px solid var(--color-border)',
          }}
        >
          <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 'var(--font-size-2xs)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-dim)',
                alignSelf: 'center',
              }}
            >
              Mark as:
            </span>
            {ALL_EXCEPTION_STATUSES.map((s) => {
              const cfg = EXCEPTION_STATUS_CONFIG[s];
              const isActive = exception.resolvedStatus === s;
              return (
                <Button
                  key={s}
                  type="button"
                  variant={isActive ? 'secondary' : 'outline'}
                  size="xs"
                  aria-pressed={isActive}
                  onClick={(e) => {
                    e.stopPropagation();
                    onResolvedStatusChange(exception.id, s);
                  }}
                >
                  {cfg.label}
                </Button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Commitment status label ───────────────────────────────────────────────────

function TitleCommitmentStatusBadge({
  status,
}: {
  status: TitleCommitmentStatus;
}) {
  const cfg = COMMITMENT_STATUS_CONFIG[status];
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

// ── Main component ────────────────────────────────────────────────────────────

interface TitleStatusProps {
  titleCommitment: TitleCommitment | undefined;
  /** Full view for Title/Attorney; summary view for Lender/Sponsor */
  showFullExceptions: boolean;
  canUpdateTitle: boolean;
}

export function TitleStatus({
  titleCommitment,
  showFullExceptions,
  canUpdateTitle,
}: TitleStatusProps) {
  const [localCommitment, setLocalCommitment] = useState<
    TitleCommitment | undefined
  >(titleCommitment);

  // Sync local state when persona changes (parent re-renders with new title data)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: reset editable copy when the persona-filtered prop changes (prototype; refactor to derive-on-render later)
    setLocalCommitment(titleCommitment);
  }, [titleCommitment]);

  const handleExceptionStatusChange = (
    id: string,
    status: TitleExceptionResolvedStatus,
  ) => {
    if (!localCommitment) return;
    setLocalCommitment({
      ...localCommitment,
      exceptions: localCommitment.exceptions.map((ex) =>
        ex.id === id ? { ...ex, resolvedStatus: status } : ex,
      ),
    });
  };

  if (!localCommitment) {
    return <EmptyState title="Title information is not visible for your role." />;
  }

  const unresolvedCount = localCommitment.exceptions.filter(
    (ex) => ex.resolvedStatus === 'unresolved',
  ).length;
  const totalExceptions = localCommitment.exceptions.length;
  const issuedDate = new Date(localCommitment.issuedDate).toLocaleDateString(
    'en-US',
    { month: 'long', day: 'numeric', year: 'numeric' },
  );

  return (
    <Card className="gap-0 overflow-hidden py-0">
      {/* Header */}
      <CardHeader style={styles.header}>
        <h3 data-slot="card-title" style={styles.title}>
          Title Status
        </h3>
        <TitleCommitmentStatusBadge status={localCommitment.status} />
      </CardHeader>

      <CardContent style={styles.body}>
        {/* Commitment meta */}
        <div
          style={{
            display: 'flex',
            gap: 'var(--spacing-lg)',
            padding: 'var(--spacing-sm) var(--spacing-md)',
            background: 'var(--color-surface-2)',
            borderBottom: '1px solid var(--color-border)',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={styles.metaKey}>Issued Date</div>
            <div style={styles.metaVal}>{issuedDate}</div>
          </div>

          <div>
            <div style={styles.metaKey}>Exceptions</div>
            <div
              style={{
                ...styles.metaVal,
                color: unresolvedCount > 0 ? 'var(--color-danger)' : 'var(--color-success)',
              }}
            >
              {unresolvedCount > 0
                ? `${unresolvedCount} unresolved of ${totalExceptions}`
                : `${totalExceptions} — all resolved`}
            </div>
          </div>

          <div>
            <div style={styles.metaKey}>Title Clear</div>
            <div
              style={{
                ...styles.metaVal,
                fontWeight: 'var(--font-weight-semibold)',
                color: unresolvedCount === 0 ? 'var(--color-success)' : 'var(--color-danger)',
              }}
            >
              {unresolvedCount === 0
                ? 'Title Clear'
                : `Pending ${unresolvedCount} item${unresolvedCount > 1 ? 's' : ''}`}
            </div>
          </div>
        </div>

        {/* Exceptions */}
        {showFullExceptions && localCommitment.exceptions.length > 0 && (
          <>
            <div
              style={{
                padding: 'var(--spacing-xs) var(--spacing-md)',
                background: 'var(--color-surface-2)',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <span
                style={{
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 'var(--font-weight-bold)',
                  letterSpacing: 'var(--letter-spacing-caps)',
                  textTransform: 'uppercase',
                  color: 'var(--color-text-dim)',
                }}
              >
                Schedule B Exceptions
              </span>
            </div>
            {localCommitment.exceptions.map((ex) => (
              <ExceptionRow
                key={ex.id}
                exception={ex}
                canUpdate={canUpdateTitle}
                onResolvedStatusChange={handleExceptionStatusChange}
              />
            ))}
          </>
        )}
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
  body: {
    padding: 0,
  },
  metaKey: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-bold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  metaVal: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-medium)',
    color: 'var(--color-text)',
  },
} as const;
