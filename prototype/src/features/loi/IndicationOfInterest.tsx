/**
 * IndicationOfInterest — IOI tracking and history component.
 *
 * Renders all IOIs in chronological order. Shows full details to Sponsor/Broker
 * (canSeeIoiDetails = true) and summary to others.
 */
import { Badge, Card, EmptyState, type BadgeTone } from '@rede/design-system';
import { type Ioi } from '@/schemas/Sourcing';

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

function daysBetween(a: string, b: string): number {
  const diffMs = new Date(b).getTime() - new Date(a).getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

// ── IOI status badge ──────────────────────────────────────────────────────────

const IOI_STATUS_LABELS: Record<Ioi['status'], string> = {
  'pending-response': 'Pending Response',
  'accepted': 'Accepted',
  'rejected': 'Rejected',
  'replaced-by-loi': 'Superseded by LOI',
};

const IOI_STATUS_TONE: Partial<Record<Ioi['status'], BadgeTone>> = {
  accepted: 'success',
  rejected: 'danger',
  'pending-response': 'warn',
  // 'replaced-by-loi' maps to undefined (neutral — no tone passed)
};

function getIoiStatusTone(status: Ioi['status']): BadgeTone | undefined {
  return IOI_STATUS_TONE[status];
}

// ── Single IOI card ───────────────────────────────────────────────────────────

function IoiCard({
  ioi,
  index,
  total,
  canSeeDetails,
  askingPrice,
}: {
  ioi: Ioi;
  index: number;
  total: number;
  canSeeDetails: boolean;
  askingPrice: number | undefined;
}) {
  const isLatest = index === total - 1;
  const responseTime =
    ioi.responseDate
      ? daysBetween(ioi.submittedDate, ioi.responseDate)
      : null;

  const priceDeltaPct =
    askingPrice !== undefined && askingPrice > 0
      ? ((ioi.priceIndicated - askingPrice) / askingPrice) * 100
      : null;

  return (
    <Card
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--spacing-sm)',
        ...(isLatest ? { borderColor: 'var(--color-accent)' } : {}),
        opacity: ioi.status === 'rejected' ? 0.75 : 1,
      }}
    >
      {/* Header row */}
      <div style={styles.ioiHeader}>
        <div style={styles.ioiTitleRow}>
          <span style={styles.ioiVersion}>IOI v{index + 1}</span>
          <Badge variant="outline" tone={getIoiStatusTone(ioi.status)}>
            {IOI_STATUS_LABELS[ioi.status]}
          </Badge>
        </div>
        <span style={styles.ioiDate}>{fmtDate(ioi.submittedDate)}</span>
      </div>

      {/* Submitted by */}
      <p style={styles.ioiSubmittedBy}>{ioi.submittedBy}</p>

      {/* Price — always visible for summary, detailed for full view */}
      <div style={styles.ioiPriceRow}>
        <span style={styles.ioiPriceLabel}>Price Indicated</span>
        <span style={styles.ioiPrice}>{fmtCurrency(ioi.priceIndicated)}</span>
        {priceDeltaPct !== null && (
          <span
            style={{
              ...styles.ioiPriceDelta,
              color: priceDeltaPct >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
            }}
          >
            {priceDeltaPct >= 0 ? '+' : ''}
            {priceDeltaPct.toFixed(1)}% vs ask
          </span>
        )}
      </div>

      {/* Full-view details */}
      {canSeeDetails && (
        <>
          {/* Response */}
          {ioi.sellerResponse && (
            <div style={styles.responseBox}>
              <p style={styles.responseLabel}>
                Seller Response
                {ioi.responseDate ? ` · ${fmtDate(ioi.responseDate)}` : ''}
                {responseTime !== null ? ` · ${responseTime}d turnaround` : ''}
              </p>
              <p style={styles.responseText}>{ioi.sellerResponse}</p>
            </div>
          )}

          {/* Notes */}
          {ioi.notes && (
            <p style={styles.ioiNotes}>{ioi.notes}</p>
          )}

          {/* Contingencies */}
          {ioi.contingencies.length > 0 && (
            <div>
              <p style={styles.contingencyLabel}>Contingencies</p>
              <ul style={styles.contingencyList}>
                {ioi.contingencies.map((c) => (
                  <li key={c.type} style={styles.contingencyItem}>
                    <span style={styles.contingencyType}>{c.type}:</span>{' '}
                    {c.description}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface IndicationOfInterestProps {
  iois: Ioi[];
  canSeeIoiDetails: boolean;
  /** Asking price from property listing (for price gap calculation) */
  askingPrice: number | undefined;
}

export function IndicationOfInterest({
  iois,
  canSeeIoiDetails,
  askingPrice,
}: IndicationOfInterestProps) {
  if (iois.length === 0) {
    return (
      <EmptyState title="No indications of interest submitted yet." />
    );
  }

  return (
    <div style={styles.root}>
      <div style={styles.timelineList}>
        {iois.map((ioi, idx) => (
          <IoiCard
            key={ioi.id}
            ioi={ioi}
            index={idx}
            total={iois.length}
            canSeeDetails={canSeeIoiDetails}
            askingPrice={askingPrice}
          />
        ))}
      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  root: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  timelineList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  ioiHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 'var(--spacing-sm)',
  },
  ioiTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap' as const,
  },
  ioiVersion: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
  },
  ioiDate: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    flexShrink: 0,
  },
  ioiSubmittedBy: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    margin: 0,
  },
  ioiPriceRow: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap' as const,
  },
  ioiPriceLabel: {
    fontSize: 'var(--font-size-2xs)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-dim)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
  },
  ioiPrice: {
    fontSize: 'var(--font-size-lg)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
  },
  ioiPriceDelta: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
  },
  responseBox: {
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border-soft)',
    borderRadius: 'var(--radius-sm)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
  },
  responseLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-dim)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-caps)',
    margin: '0 0 var(--spacing-xs)',
  },
  responseText: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    lineHeight: 1.5,
    margin: 0,
  },
  ioiNotes: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    lineHeight: 1.5,
    margin: 0,
    fontStyle: 'italic' as const,
  },
  contingencyLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-dim)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-caps)',
    margin: '0 0 var(--spacing-xs)',
  },
  contingencyList: {
    margin: 0,
    paddingLeft: 'var(--spacing-md)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-2xs)',
  },
  contingencyItem: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    lineHeight: 1.4,
  },
  contingencyType: {
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
  },
} as const;
