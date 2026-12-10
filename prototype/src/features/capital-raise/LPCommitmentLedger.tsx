/**
 * LPCommitmentLedger — LP commitment table for the Capital Raise surface.
 *
 * Sponsor view: full ledger (all LP rows + total row).
 * LP view: only their own row + aggregate total summary.
 *
 * Receives pre-filtered data from CapitalRaiseProjection — does NOT branch
 * on viewer.role to decide what to display.
 */
import { Card, Badge, MoneyFigure, EmptyState, type BadgeTone } from '@rede/design-system';
import { formatMoney, formatPercent } from '@/lib/format';
import { type CapitalCommitment } from '@/schemas/CapitalCommitment';
import { type Party } from '@/schemas/Party';

// ── Status display config ─────────────────────────────────────────────────────

type CommitmentStatus = CapitalCommitment['status'];

interface StatusConfig {
  icon: string;
  label: string;
  tone: BadgeTone | 'none';
}

const STATUS_CONFIG: Record<CommitmentStatus, StatusConfig> = {
  'not-contacted': { icon: '○', label: 'Not Contacted', tone: 'none' },
  'pitched':       { icon: '◌', label: 'Pitched',       tone: 'warn' },
  'soft-circle':   { icon: '◌', label: 'Soft Circle',   tone: 'warn' },
  'hard-commit':   { icon: '⟳', label: 'Hard Commit',   tone: 'investor' },
  'subscription-signed': { icon: '⟳', label: 'Sub. Signed', tone: 'investor' },
  'funded':        { icon: '●', label: 'Funded',        tone: 'success' },
  'withdrawn':     { icon: '⚠', label: 'Withdrawn',     tone: 'danger' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

// ── Props ─────────────────────────────────────────────────────────────────────

export interface LPCommitmentLedgerProps {
  commitments: CapitalCommitment[];
  parties: Party[];
  targetEquityRaise: number;
  /** True = Sponsor view (show full ledger); false = LP view (own row only) */
  canSeeFullLedger: boolean;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function LPCommitmentLedger({
  commitments,
  parties,
  targetEquityRaise,
  canSeeFullLedger,
}: LPCommitmentLedgerProps) {
  const partyMap = new Map(parties.map((p) => [p.id, p]));

  const totalCommitted = commitments.reduce((sum, c) => sum + c.committedAmount, 0);
  const pctOfTarget = targetEquityRaise > 0 ? totalCommitted / targetEquityRaise : 0;

  if (commitments.length === 0) {
    return <EmptyState title="No commitments to display." />;
  }

  return (
    <div style={styles.root}>
      {/* ── LP view aggregate banner ── */}
      {!canSeeFullLedger && (
        <div style={styles.aggregateBanner}>
          <span style={styles.aggregateLabel}>Total Raise Progress</span>
          <span style={styles.aggregateValue}>
            {formatMoney(totalCommitted)} raised of {formatMoney(targetEquityRaise)} target
          </span>
          <span style={styles.aggregatePct}>({formatPercent(pctOfTarget * 100, 1)})</span>
        </div>
      )}

      {/* ── Table ── */}
      <Card className="gap-0 overflow-hidden py-0">
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={{ ...styles.th, ...styles.thLeft }}>LP Name</th>
              <th style={{ ...styles.th, ...styles.thLeft }}>Firm</th>
              <th style={{ ...styles.th, ...styles.thRight }}>Commitment</th>
              <th style={{ ...styles.th, ...styles.thCenter }}>% of Target</th>
              <th style={{ ...styles.th, ...styles.thCenter }}>Status</th>
              <th style={{ ...styles.th, ...styles.thCenter }}>Soft Circle</th>
              <th style={{ ...styles.th, ...styles.thCenter }}>Hard Commit</th>
            </tr>
          </thead>
          <tbody>
            {commitments.map((c) => {
              const party = partyMap.get(c.lpPartyId);
              const cfg = STATUS_CONFIG[c.status];
              const pct = targetEquityRaise > 0 ? c.committedAmount / targetEquityRaise : 0;

              return (
                <tr key={c.id} style={styles.tr}>
                  <td style={{ ...styles.td, ...styles.tdLeft }}>
                    <span style={styles.personName}>
                      {party?.personName ?? c.lpPartyId}
                    </span>
                  </td>
                  <td style={{ ...styles.td, ...styles.tdLeft }}>
                    <span style={styles.firmName}>
                      {party?.firmName ?? '—'}
                    </span>
                  </td>
                  <td style={{ ...styles.td, ...styles.tdRight }}>
                    <MoneyFigure value={c.committedAmount} className="text-sm" />
                  </td>
                  <td style={{ ...styles.td, ...styles.tdCenter }}>
                    <MoneyFigure value={pct * 100} kind="percent" fractionDigits={1} className="text-sm" />
                  </td>
                  <td style={{ ...styles.td, ...styles.tdCenter }}>
                    {cfg.tone === 'none' ? (
                      <Badge variant="outline">
                        <span style={styles.statusIcon}>{cfg.icon}</span>
                        {cfg.label}
                      </Badge>
                    ) : (
                      <Badge tone={cfg.tone}>
                        <span style={styles.statusIcon}>{cfg.icon}</span>
                        {cfg.label}
                      </Badge>
                    )}
                  </td>
                  <td style={{ ...styles.td, ...styles.tdCenter }}>
                    <span style={styles.dateText}>{formatDate(c.softCircledAt)}</span>
                  </td>
                  <td style={{ ...styles.td, ...styles.tdCenter }}>
                    <span style={styles.dateText}>{formatDate(c.hardCommittedAt)}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* ── Total row (Sponsor view only) ── */}
          {canSeeFullLedger && (
            <tfoot>
              <tr style={styles.totalRow}>
                <td colSpan={2} style={{ ...styles.td, ...styles.tdLeft }}>
                  <span style={styles.totalLabel}>Total Committed</span>
                </td>
                <td style={{ ...styles.td, ...styles.tdRight }}>
                  <MoneyFigure value={totalCommitted} className="text-sm font-bold" />
                </td>
                <td style={{ ...styles.td, ...styles.tdCenter }}>
                  <span style={styles.totalPct}>
                    {formatPercent(pctOfTarget * 100, 1)} of target
                  </span>
                </td>
                <td colSpan={3} style={{ ...styles.td, ...styles.tdCenter }}>
                  <span style={styles.totalMeta}>
                    {formatMoney(totalCommitted)} of {formatMoney(targetEquityRaise)}
                  </span>
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </Card>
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
  aggregateBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    fontSize: 'var(--font-size-base)',
  },
  aggregateLabel: {
    color: 'var(--color-text-muted)',
    fontWeight: 'var(--font-weight-semibold)',
  },
  aggregateValue: {
    color: 'var(--color-text)',
    fontWeight: 'var(--font-weight-semibold)',
  },
  aggregatePct: {
    color: 'var(--color-text-dim)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    fontSize: 'var(--font-size-base)',
    background: 'var(--color-surface)',
  },
  th: {
    padding: 'var(--spacing-sm) var(--spacing-md)',
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: 'var(--letter-spacing-label)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
    background: 'var(--color-surface-2)',
    borderBottom: '1px solid var(--color-border)',
    whiteSpace: 'nowrap' as const,
  },
  thLeft: { textAlign: 'left' as const },
  thRight: { textAlign: 'right' as const },
  thCenter: { textAlign: 'center' as const },
  tr: {
    borderBottom: '1px solid var(--color-border-soft)',
  },
  td: {
    padding: 'var(--spacing-sm) var(--spacing-md)',
    verticalAlign: 'middle' as const,
  },
  tdLeft: { textAlign: 'left' as const },
  tdRight: { textAlign: 'right' as const },
  tdCenter: { textAlign: 'center' as const },
  personName: {
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
  },
  firmName: {
    color: 'var(--color-text-muted)',
    fontSize: 'var(--font-size-sm)',
  },
  statusIcon: {
    fontSize: 'var(--font-size-xs)',
    lineHeight: 1,
  },
  dateText: {
    color: 'var(--color-text-muted)',
    fontSize: 'var(--font-size-sm)',
    whiteSpace: 'nowrap' as const,
  },
  totalRow: {
    background: 'var(--color-surface-2)',
    borderTop: '2px solid var(--color-border)',
  },
  totalLabel: {
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    fontSize: 'var(--font-size-base)',
  },
  totalPct: {
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-success)',
    fontSize: 'var(--font-size-sm)',
  },
  totalMeta: {
    color: 'var(--color-text-dim)',
    fontSize: 'var(--font-size-sm)',
  },
} as const;
