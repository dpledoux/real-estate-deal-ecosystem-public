/**
 * LOICard — LOI key terms display card.
 *
 * Two-column layout:
 *   Left:  Badge trail (Draft → Sent → Signed) showing LOI status progression
 *   Right: Key terms (Offer Price, EMD, Contingency Period)
 *
 * Receives LoiProjectedView — never branches on viewer.role.
 */
import { Badge, Card } from '@rede/design-system';
import { type LoiProjectedView } from '@/lib/projectDealForLoi';
import { type LoiStatus } from '@/schemas/Sourcing';

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ── LOI status → display label ────────────────────────────────────────────────

const LOI_STATUS_LABELS: Record<LoiStatus, string> = {
  draft: 'Draft',
  negotiating: 'Sent',       // Display "Sent" for negotiating state
  signed: 'Signed',
  expired: 'Expired',
  voided: 'Voided',
};

function getStatusTone(status: LoiStatus): 'success' | 'danger' | 'warn' {
  switch (status) {
    case 'signed': return 'success';
    case 'expired': case 'voided': return 'danger';
    case 'draft': case 'negotiating': return 'warn';
    default: { const _e: never = status; return _e; }
  }
}

// ── Badge trail steps ─────────────────────────────────────────────────────────
// Models the LOI lifecycle as a left-to-right progression.

type TrailStep = 'Draft' | 'Sent' | 'Signed';

const TRAIL_STEPS: TrailStep[] = ['Draft', 'Sent', 'Signed'];

function getTrailActiveIndex(status: LoiStatus): number {
  switch (status) {
    case 'draft': return 0;
    case 'negotiating': return 1;
    case 'signed': return 2;
    case 'expired': return 2;
    case 'voided': return 2;
    default: {
      const _e: never = status;
      return _e;
    }
  }
}

// ── Badge trail ───────────────────────────────────────────────────────────────

function BadgeTrail({ status }: { status: LoiStatus }) {
  const activeIndex = getTrailActiveIndex(status);
  const isTerminal = status === 'expired' || status === 'voided';

  return (
    <div style={styles.trail}>
      {TRAIL_STEPS.map((step, i) => {
        const isDone = i < activeIndex;
        const isActive = i === activeIndex;
        const isError = isActive && isTerminal;

        return (
          <div key={step} style={styles.trailStepWrap}>
            {/* Connector line */}
            {i > 0 && (
              <div
                style={{
                  ...styles.trailConnector,
                  background: isDone ? 'var(--color-success)' : 'var(--color-border)',
                }}
              />
            )}
            <div style={styles.trailBadge}>
              {/* Circle indicator */}
              <div
                style={{
                  ...styles.trailCircle,
                  background: isDone
                    ? 'var(--color-success)'
                    : isActive && !isError
                      ? 'var(--color-accent)'
                      : isError
                        ? 'var(--color-danger)'
                        : 'var(--color-surface-3)',
                  border: isDone || isActive
                    ? 'none'
                    : '2px solid var(--color-border)',
                }}
              >
                {isDone && <span style={styles.checkMark}>&#10003;</span>}
              </div>
              <span
                style={{
                  ...styles.trailLabel,
                  color: isDone
                    ? 'var(--color-success)'
                    : isActive && !isError
                      ? 'var(--color-accent)'
                      : isError
                        ? 'var(--color-danger)'
                        : 'var(--color-text-dim)',
                  fontWeight: isActive ? 'var(--font-weight-bold)' : 'var(--font-weight-normal)',
                }}
              >
                {step}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Key terms row ─────────────────────────────────────────────────────────────

function TermRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.termRow}>
      <span style={styles.termLabel}>{label}</span>
      <span style={styles.termValue}>{value}</span>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface LOICardProps {
  loi: LoiProjectedView;
}

export function LOICard({ loi }: LOICardProps) {
  // Contingency period: max daysToRemove across all contingencies
  const contingencyPeriodDays = loi.contingencies.length > 0
    ? Math.max(...loi.contingencies.map((c) => c.daysToRemove))
    : null;

  const statusLabel = LOI_STATUS_LABELS[loi.status];

  return (
    <Card className="py-0 gap-0" style={styles.root}>
      <h4 style={styles.sectionTitle}>Letter of Intent</h4>

      <div style={styles.twoCol}>
        {/* ── Left: Badge trail ── */}
        <div style={styles.leftCol}>
          <p style={styles.colHeader}>Status</p>
          <BadgeTrail status={loi.status} />

          {/* Status detail */}
          <div style={styles.statusDetail}>
            <Badge variant="outline" tone={getStatusTone(loi.status)}>{statusLabel}</Badge>
            {loi.status === 'signed' && loi.signedDate && (
              <span style={styles.signedDateNote}>
                Signed {fmtDate(loi.signedDate)}
              </span>
            )}
          </div>
        </div>

        {/* ── Right: Key terms ── */}
        <div style={styles.rightCol}>
          <p style={styles.colHeader}>Key Terms</p>
          <div style={styles.termsStack}>
            <TermRow label="Offer Price" value={fmtCurrency(loi.purchasePrice)} />
            <TermRow label="EMD" value={fmtCurrency(loi.emd)} />
            {contingencyPeriodDays !== null && (
              <TermRow label="Contingency Period" value={`${contingencyPeriodDays} days`} />
            )}
            {loi.closingDateTarget && (
              <TermRow label="Target Close" value={fmtDate(loi.closingDateTarget)} />
            )}
            {loi.emdStatus && (
              <TermRow
                label="EMD Status"
                value={
                  loi.emdStatus === 'applied-to-purchase'
                    ? 'Applied to Purchase'
                    : loi.emdStatus.charAt(0).toUpperCase() + loi.emdStatus.slice(1)
                }
              />
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  root: {
    padding: 'var(--spacing-md)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  sectionTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: '0 0 var(--spacing-xs)',
    paddingBottom: 'var(--spacing-sm)',
    borderBottom: '1px solid var(--color-border-soft)',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.04em',
  },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 'var(--spacing-lg)',
  },
  leftCol: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  rightCol: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-sm)',
  },
  colHeader: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: '0.05em',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
    margin: 0,
  },
  trail: {
    display: 'flex',
    alignItems: 'center',
    gap: 0,
    flexWrap: 'wrap' as const,
  },
  trailStepWrap: {
    display: 'flex',
    alignItems: 'center',
  },
  trailConnector: {
    width: 'var(--space-6)',
    height: '2px',
  },
  trailBadge: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 'var(--space-1)',
  },
  trailCircle: {
    width: 'var(--space-5)',
    height: 'var(--space-5)',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    fontSize: 'var(--font-size-xs)',
    color: 'white',
    fontWeight: 'var(--font-weight-bold)',
  },
  trailLabel: {
    fontSize: 'var(--font-size-xs)',
    letterSpacing: '0.03em',
    textTransform: 'uppercase' as const,
  },
  statusDetail: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap' as const,
  },
  signedDateNote: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
  },
  termsStack: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    overflow: 'hidden',
  },
  termRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    borderBottom: '1px solid var(--color-border-soft)',
    gap: 'var(--spacing-sm)',
  },
  termLabel: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    fontWeight: 'var(--font-weight-medium)',
  },
  termValue: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
  },
} as const;
