/**
 * NOITracker — Monthly NOI actuals vs. budget table.
 *
 * 12-month table: Month | Budget | Actual | Variance %
 * Includes a running cumulative row at the bottom.
 *
 * Per design notes: shows 12 months of NOI (Jan–Dec 2027),
 * monthly budget vs. actual variance.
 *
 * Receives NOIRecord[] from the AMExitProjection — no role branching.
 */
import {
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@rede/design-system';
import { type NOIRecord } from '@/schemas/AssetManagement';

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtMonth(monthStr: string): string {
  // "2027-01" → "Jan 2027"
  const [year, month] = monthStr.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function fmtVariance(v: number): string {
  const pct = (v * 100).toFixed(1);
  return v >= 0 ? `+${pct}%` : `${pct}%`;
}

// ── Variance badge ────────────────────────────────────────────────────────────

function VarianceCell({ variancePct }: { variancePct: number }) {
  const color = variancePct >= 0 ? 'var(--color-success)' : 'var(--color-danger)';
  return (
    <TableCell style={{ ...styles.td, color, fontWeight: 'var(--font-weight-semibold)', textAlign: 'right' as const }}>
      {fmtVariance(variancePct)}
    </TableCell>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface NOITrackerProps {
  records: NOIRecord[];
}

export function NOITracker({ records }: NOITrackerProps) {
  if (records.length === 0) {
    return (
      <Card style={styles.root}>
        <CardHeader style={styles.cardHeader}>
          <h4 data-slot="card-title" style={styles.sectionTitle}>
            NOI Tracker — Actuals vs. Budget
          </h4>
        </CardHeader>
        <CardContent style={styles.cardContent}>
          <EmptyState title="No NOI records available." />
        </CardContent>
      </Card>
    );
  }

  // Cumulative totals
  const totalBudget = records.reduce((s, r) => s + r.budgetNoi, 0);
  const totalActual = records.reduce((s, r) => s + r.actualNoi, 0);
  const cumulativeVariancePct = totalBudget > 0
    ? (totalActual - totalBudget) / totalBudget
    : 0;

  return (
    <Card style={styles.root}>
      <CardHeader style={styles.cardHeader}>
        <div style={styles.header}>
          <h4 data-slot="card-title" style={styles.sectionTitle}>
            NOI Tracker — Actuals vs. Budget
          </h4>
          <div style={styles.headerMeta}>
            <span style={styles.metaLabel}>Period:</span>
            <span style={styles.metaValue}>
              {fmtMonth(records[0]?.month ?? '')} – {fmtMonth(records[records.length - 1]?.month ?? '')}
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent style={styles.cardContent}>
        <Table style={styles.table}>
          <TableHeader>
            <TableRow>
              <TableHead style={styles.th}>Month</TableHead>
              <TableHead style={{ ...styles.th, textAlign: 'right' as const }}>Budget NOI</TableHead>
              <TableHead style={{ ...styles.th, textAlign: 'right' as const }}>Actual NOI</TableHead>
              <TableHead style={{ ...styles.th, textAlign: 'right' as const }}>Variance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.map((r) => (
              <TableRow key={r.month}>
                <TableCell style={styles.td}>{fmtMonth(r.month)}</TableCell>
                <TableCell style={{ ...styles.td, textAlign: 'right' as const, color: 'var(--color-text-muted)' }}>
                  {fmtCurrency(r.budgetNoi)}
                </TableCell>
                <TableCell style={{ ...styles.td, textAlign: 'right' as const, fontWeight: 'var(--font-weight-semibold)' }}>
                  {fmtCurrency(r.actualNoi)}
                </TableCell>
                <VarianceCell variancePct={r.variancePct} />
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow style={styles.totalRow}>
              <TableCell style={{ ...styles.td, ...styles.totalCell }}>YTD Total</TableCell>
              <TableCell style={{ ...styles.td, ...styles.totalCell, textAlign: 'right' as const, color: 'var(--color-text-muted)' }}>
                {fmtCurrency(totalBudget)}
              </TableCell>
              <TableCell style={{ ...styles.td, ...styles.totalCell, textAlign: 'right' as const }}>
                {fmtCurrency(totalActual)}
              </TableCell>
              <TableCell
                style={{
                  ...styles.td,
                  ...styles.totalCell,
                  textAlign: 'right' as const,
                  color: cumulativeVariancePct >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
                }}
              >
                {fmtVariance(cumulativeVariancePct)}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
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
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
    flexWrap: 'wrap' as const,
  },
  sectionTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: 0,
    paddingBottom: 'var(--spacing-sm)',
    borderBottom: '1px solid var(--color-border-soft)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
    flex: 1,
  },
  headerMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-xs)',
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
  },
  metaLabel: {
    fontWeight: 'var(--font-weight-semibold)',
    textTransform: 'uppercase' as const,
    fontSize: 'var(--font-size-xs)',
    letterSpacing: 'var(--letter-spacing-caps)',
  },
  metaValue: {
    color: 'var(--color-text-muted)',
  },
  tableWrap: {
    overflowX: 'auto' as const,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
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
    borderBottom: '2px solid var(--color-border)',
  },
  td: {
    padding: 'var(--spacing-xs) var(--spacing-sm)',
    color: 'var(--color-text)',
    borderBottom: '1px solid var(--color-border-soft)',
    fontVariantNumeric: 'tabular-nums',
  },
  totalRow: {
    background: 'var(--color-surface-2)',
  },
  totalCell: {
    fontWeight: 'var(--font-weight-bold)',
    borderTop: '2px solid var(--color-border)',
    borderBottom: 'none',
  },
  emptyText: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-dim)',
    margin: 0,
    fontStyle: 'italic' as const,
  },
} as const;
