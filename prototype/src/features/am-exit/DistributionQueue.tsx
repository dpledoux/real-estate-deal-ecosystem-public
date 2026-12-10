/**
 * DistributionQueue — Past and upcoming distributions display.
 *
 * Per design notes:
 *   - Shows past distributions (e.g., "Q1 2028: $15,000" to each LP)
 *   - Shows projected next distribution
 *
 * Receives Distribution[] from the AMExitProjection — no role branching.
 *
 * ── DS conformance (REA-71) ──────────────────────────────────────────────────
 * Chrome is built on `@rede/design-system` primitives (Card / Table / Badge /
 * EmptyState). Status pills carry DS semantic tones; the section heading is a
 * native <h4 data-slot="card-title"> to preserve the heading role (REA-50). No
 * hex / raw-px design literals remain.
 */
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type BadgeTone,
} from '@rede/design-system';
import { type Distribution, type DistributionStatus } from '@/schemas/AssetManagement';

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

// ── Distribution status display ───────────────────────────────────────────────

const STATUS_TONES: Record<DistributionStatus, BadgeTone> = {
  projected: 'info',
  approved: 'warn',
  paid: 'success',
};

const STATUS_LABELS: Record<DistributionStatus, string> = {
  projected: 'Projected',
  approved: 'Approved',
  paid: 'Paid',
};

function StatusBadge({ status }: { status: DistributionStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}

// ── Distribution row ──────────────────────────────────────────────────────────

function DistributionRow({ dist }: { dist: Distribution }) {
  return (
    <TableRow>
      <TableCell style={styles.td}>{dist.period}</TableCell>
      <TableCell style={styles.td}>{fmtDate(dist.distributionDate)}</TableCell>
      <TableCell style={{ ...styles.td, textAlign: 'right' as const, fontWeight: 'var(--font-weight-bold)' }}>
        {fmtCurrency(dist.amountPerLp)}
      </TableCell>
      <TableCell style={{ ...styles.td, textAlign: 'right' as const, color: 'var(--color-text-muted)' }}>
        {fmtCurrency(dist.totalAmount)}
      </TableCell>
      <TableCell style={styles.td}>
        <StatusBadge status={dist.status} />
      </TableCell>
      {dist.notes && (
        <TableCell style={{ ...styles.td, color: 'var(--color-text-dim)', fontSize: 'var(--font-size-2xs)' }}>
          {dist.notes}
        </TableCell>
      )}
    </TableRow>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface DistributionQueueProps {
  distributions: Distribution[];
}

export function DistributionQueue({ distributions }: DistributionQueueProps) {
  if (distributions.length === 0) {
    return (
      <Card style={styles.root}>
        <CardHeader style={styles.cardHeader}>
          <h4 data-slot="card-title" style={styles.sectionTitle}>
            Distribution History
          </h4>
        </CardHeader>
        <CardContent style={styles.cardContent}>
          <EmptyState title="No distributions have been issued for this deal." />
        </CardContent>
      </Card>
    );
  }

  const paid = distributions.filter((d) => d.status === 'paid');
  const upcoming = distributions.filter((d) => d.status !== 'paid');

  const totalPaid = paid.reduce((s, d) => s + d.totalAmount, 0);
  const totalPerLpPaid = paid.reduce((s, d) => s + d.amountPerLp, 0);

  return (
    <Card style={styles.root}>
      <CardHeader style={styles.cardHeader}>
        <h4 data-slot="card-title" style={styles.sectionTitle}>
          Distribution History
        </h4>
      </CardHeader>

      <CardContent style={styles.cardContent}>
        {/* ── Summary strip ── */}
        <div style={styles.summaryStrip}>
          <div style={styles.summaryItem}>
            <span style={styles.summaryLabel}>Distributions Paid</span>
            <span style={styles.summaryValue}>{paid.length}</span>
          </div>
          <div style={styles.summaryDivider} />
          <div style={styles.summaryItem}>
            <span style={styles.summaryLabel}>Total Distributed</span>
            <span style={styles.summaryValue}>{fmtCurrency(totalPaid)}</span>
          </div>
          <div style={styles.summaryDivider} />
          <div style={styles.summaryItem}>
            <span style={styles.summaryLabel}>Per-LP Total</span>
            <span style={styles.summaryValue}>{fmtCurrency(totalPerLpPaid)}</span>
          </div>
          <div style={styles.summaryDivider} />
          <div style={styles.summaryItem}>
            <span style={styles.summaryLabel}>Next Distribution</span>
            <span
              style={{
                ...styles.summaryValue,
                color: upcoming.length > 0 ? 'var(--color-warn)' : 'var(--color-text-dim)',
              }}
            >
              {upcoming[0]?.period ?? 'Pending'}
            </span>
          </div>
        </div>

        {/* ── All distributions table ── */}
        <Table style={styles.table}>
          <TableHeader>
            <TableRow>
              <TableHead style={styles.th}>Period</TableHead>
              <TableHead style={styles.th}>Date</TableHead>
              <TableHead style={{ ...styles.th, textAlign: 'right' as const }}>Per LP</TableHead>
              <TableHead style={{ ...styles.th, textAlign: 'right' as const }}>Total</TableHead>
              <TableHead style={styles.th}>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {distributions.map((d) => (
              <DistributionRow key={d.id} dist={d} />
            ))}
          </TableBody>
        </Table>

        {/* ── Projected next ── */}
        {upcoming.length === 0 && (
          <div style={styles.pendingNote}>
            <span style={styles.pendingIcon}>&#128197;</span>
            <span>
              Next distribution is pending. Distributions are issued quarterly based on operating cash flow after debt service.
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  root: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    padding: 'var(--spacing-md)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  cardHeader: {
    padding: 0,
  },
  cardContent: {
    padding: 0,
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
    letterSpacing: 'var(--letter-spacing-label)',
  },
  summaryStrip: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-lg)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    flexWrap: 'wrap' as const,
    overflowX: 'auto' as const,
  },
  summaryItem: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-2xs)',
    flexShrink: 0,
  },
  summaryLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  summaryValue: {
    fontSize: 'var(--font-size-md)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
  },
  summaryDivider: {
    width: '1px',
    height: 'var(--space-7)',
    background: 'var(--color-border)',
    flexShrink: 0,
  },
  table: {
    fontSize: 'var(--font-size-sm)',
  },
  th: {
    padding: 'var(--spacing-xs) var(--spacing-sm)',
    textAlign: 'left' as const,
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  td: {
    padding: 'var(--spacing-xs) var(--spacing-sm)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
  },
  pendingNote: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 'var(--spacing-xs)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border-soft)',
    borderRadius: 'var(--radius-xs)',
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    lineHeight: 1.4,
  },
  pendingIcon: {
    fontSize: 'var(--font-size-md)',
    flexShrink: 0,
  },
} as const;
