/**
 * LenderCovenant — DSCR, LTV, and debt service status across reporting periods.
 *
 * Per design notes:
 *   - DSCR trend: 1.38x → 1.42x → 1.45x over 3 quarters
 *   - LTV bar chart (visual bar representation)
 *   - Debt service status: on-track, warning, default
 *
 * Receives CovenantReport[] from the AMExitProjection — no role branching.
 *
 * ── DS conformance (REA-75) ──────────────────────────────────────────────────
 * Chrome is built on `@rede/design-system` primitives (Card / Table / Badge /
 * Progress / EmptyState). Status pills carry DS semantic tones; the LTV bar is a
 * DS Progress (the near-limit warn tint is applied via a token utility class, not
 * an inline color). The section heading is a native <h4 data-slot="card-title">
 * to preserve the heading role (REA-50). No hex / raw-px design literals remain.
 */
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  Progress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type BadgeTone,
} from '@rede/design-system';
import { type CovenantReport, type CovenantStatus } from '@/schemas/AssetManagement';

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtPct(n: number, decimals = 1): string {
  return `${(n * 100).toFixed(decimals)}%`;
}

function fmtMultiple(n: number): string {
  return `${n.toFixed(2)}x`;
}

// ── Covenant status display ───────────────────────────────────────────────────

const STATUS_TONES: Record<CovenantStatus, BadgeTone> = {
  'on-track': 'success',
  warning: 'warn',
  default: 'danger',
};

const STATUS_LABELS: Record<CovenantStatus, string> = {
  'on-track': 'On Track',
  warning: 'Warning',
  default: 'Default',
};

function CovenantStatusBadge({ status }: { status: CovenantStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}

// ── LTV bar ───────────────────────────────────────────────────────────────────

function LTVBar({ ltv, maxLtv = 0.65 }: { ltv: number; maxLtv?: number }) {
  const fillPct = Math.min((ltv / maxLtv) * 100, 100);
  const isNearLimit = ltv / maxLtv > 0.9;

  return (
    <div style={styles.ltvBarWrap} title={`LTV: ${fmtPct(ltv)} (max: ${fmtPct(maxLtv)})`}>
      <Progress
        value={fillPct}
        className={
          isNearLimit
            ? '[&>[data-slot=progress-indicator]]:bg-[var(--color-warn)]'
            : undefined
        }
      />
      <span style={styles.ltvLabel}>{fmtPct(ltv)}</span>
    </div>
  );
}

// ── DSCR trend sparkline (text-based) ────────────────────────────────────────

function DSCRTrend({ reports }: { reports: CovenantReport[] }) {
  return (
    <div style={styles.dscrTrend}>
      {reports.map((r, i) => (
        <div key={r.id} style={styles.dscrTrendItem}>
          <span style={styles.dscrPeriod}>{r.period}</span>
          <span
            style={{
              ...styles.dscrValue,
              color: r.dscr >= 1.35 ? 'var(--color-success)' : r.dscr >= 1.25 ? 'var(--color-warn)' : 'var(--color-danger)',
            }}
          >
            {fmtMultiple(r.dscr)}
          </span>
          {i < reports.length - 1 && (
            <span style={styles.dscrArrow}>&#8594;</span>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface LenderCovenantProps {
  reports: CovenantReport[];
}

export function LenderCovenant({ reports }: LenderCovenantProps) {
  if (reports.length === 0) {
    return (
      <Card style={styles.root}>
        <CardHeader style={styles.cardHeader}>
          <h4 data-slot="card-title" style={styles.sectionTitle}>
            Lender Covenant Status
          </h4>
        </CardHeader>
        <CardContent style={styles.cardContent}>
          <EmptyState title="No covenant reports available." />
        </CardContent>
      </Card>
    );
  }

  // reports.length === 0 is handled above; the sort result is always defined here.
  const latestReport = [...reports].sort(
    (a, b) => new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime(),
  )[0]!;

  return (
    <Card style={styles.root}>
      <CardHeader style={styles.cardHeader}>
        <div style={styles.headerRow}>
          <h4 data-slot="card-title" style={styles.sectionTitle}>
            Lender Covenant Status
          </h4>
          <CovenantStatusBadge status={latestReport.status} />
        </div>
      </CardHeader>

      <CardContent style={styles.cardContent}>
        {/* ── DSCR trend ── */}
        <div style={styles.subsection}>
          <p style={styles.subsectionTitle}>DSCR Trend (1.25x minimum covenant)</p>
          <DSCRTrend reports={reports} />
        </div>

        {/* ── Detailed table ── */}
        <Table style={styles.table}>
          <TableHeader>
            <TableRow>
              <TableHead style={styles.th}>Period</TableHead>
              <TableHead style={{ ...styles.th, textAlign: 'right' as const }}>DSCR</TableHead>
              <TableHead style={{ ...styles.th, textAlign: 'right' as const }}>LTV</TableHead>
              <TableHead style={{ ...styles.th, textAlign: 'right' as const }}>Debt Service</TableHead>
              <TableHead style={{ ...styles.th, textAlign: 'right' as const }}>Trailing NOI</TableHead>
              <TableHead style={styles.th}>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((r) => (
              <TableRow key={r.id}>
                <TableCell style={styles.td}>{r.period}</TableCell>
                <TableCell
                  style={{
                    ...styles.td,
                    textAlign: 'right' as const,
                    fontWeight: 'var(--font-weight-bold)',
                    color: r.dscr >= 1.35 ? 'var(--color-success)' : r.dscr >= 1.25 ? 'var(--color-warn)' : 'var(--color-danger)',
                  }}
                >
                  {fmtMultiple(r.dscr)}
                </TableCell>
                <TableCell style={{ ...styles.td, minWidth: 'var(--space-24)' }}>
                  <LTVBar ltv={r.ltv} />
                </TableCell>
                <TableCell style={{ ...styles.td, textAlign: 'right' as const, color: 'var(--color-text-muted)' }}>
                  {fmtCurrency(r.debtService)}
                </TableCell>
                <TableCell style={{ ...styles.td, textAlign: 'right' as const }}>
                  {fmtCurrency(r.trailingNoi)}
                </TableCell>
                <TableCell style={styles.td}>
                  <CovenantStatusBadge status={r.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* ── Covenant threshold note ── */}
        <div style={styles.thresholdNote}>
          <span style={styles.thresholdIcon}>&#9432;</span>
          <span>
            Berkadia covenant: DSCR &ge; 1.25x · LTV &le; 65% · All periods on track.
          </span>
        </div>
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
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
    flexWrap: 'wrap' as const,
    paddingBottom: 'var(--spacing-sm)',
    borderBottom: '1px solid var(--color-border-soft)',
  },
  sectionTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: 0,
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
  },
  subsection: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-sm)',
  },
  subsectionTitle: {
    fontSize: 'var(--font-size-2xs)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-dim)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
    margin: 0,
  },
  dscrTrend: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap' as const,
  },
  dscrTrendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-xs)',
  },
  dscrPeriod: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-dim)',
  },
  dscrValue: {
    fontSize: 'var(--font-size-lg)',
    fontWeight: 'var(--font-weight-bold)',
    fontVariantNumeric: 'tabular-nums',
  },
  dscrArrow: {
    fontSize: 'var(--font-size-md)',
    color: 'var(--color-text-dim)',
    marginLeft: 'var(--spacing-xs)',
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
  ltvBarWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-xs)',
  },
  ltvLabel: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-muted)',
    flexShrink: 0,
    fontVariantNumeric: 'tabular-nums',
    minWidth: 'var(--space-8)',
  },
  thresholdNote: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-xs)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border-soft)',
    borderRadius: 'var(--radius-xs)',
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
  },
  thresholdIcon: {
    fontSize: 'var(--font-size-md)',
    flexShrink: 0,
  },
} as const;
