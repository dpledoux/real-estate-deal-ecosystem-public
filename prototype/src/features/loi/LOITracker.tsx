/**
 * LOITracker — LOI negotiation and key terms component.
 *
 * Renders the LOI state from the LoiProjectedView:
 *   - Status badge (draft/negotiating/signed/expired/voided)
 *   - Key terms table (price, contingencies, EMD, closing date, carryback, assumptions)
 *   - Amendment history (version log — sponsor/broker only)
 *   - Negotiation tracker (party log — sponsor/broker only)
 *   - Attorney: legal terms highlighted
 *
 * Components never branch on viewer.role — render from the projection only.
 *
 * DS conformance (REA-77): chrome is built from @rede/design-system primitives
 * (Card / Table / Badge / Button / MetricTile / MoneyFigure). Residual inline
 * styles reference DS tokens only — no hex / rgba / numeric fontWeight / raw-px
 * fontSize literals. Section titles stay native <h4 data-slot="card-title"> so
 * the heading role survives the Card swap (REA-50 guard).
 */
import { type ReactNode } from 'react';
import {
  type BadgeTone,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  MetricTile,
  MoneyFigure,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@rede/design-system';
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

function daysUntil(iso: string): number {
  const now = new Date();
  const target = new Date(iso);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

// ── LOI status badge ──────────────────────────────────────────────────────────

const LOI_STATUS_LABELS: Record<LoiStatus, string> = {
  draft: 'Draft',
  negotiating: 'Negotiating',
  signed: 'Signed',
  expired: 'Expired',
  voided: 'Voided',
};

// Maps an LOI status to its DS semantic Badge tone (mirrors LOICard).
function getStatusTone(status: LoiStatus): BadgeTone {
  switch (status) {
    case 'signed': return 'success';
    case 'expired': case 'voided': return 'danger';
    case 'draft': case 'negotiating': return 'warn';
    default: { const _e: never = status; return _e; }
  }
}

// ── EMD status display ────────────────────────────────────────────────────────

const EMD_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  deposited: 'Deposited',
  'applied-to-purchase': 'Applied to Purchase',
  refunded: 'Refunded',
};

// ── Negotiation action colors ─────────────────────────────────────────────────

const NEGOTIATION_ACTION_COLORS: Record<string, string> = {
  submitted: 'var(--color-investor)',
  accepted: 'var(--color-success)',
  countered: 'var(--color-warn)',
  rejected: 'var(--color-danger)',
};

// ── Key terms row ─────────────────────────────────────────────────────────────

function KeyTermRow({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: ReactNode;
  highlight?: boolean;
}) {
  return (
    <TableRow>
      <TableCell style={styles.termLabel}>{label}</TableCell>
      <TableCell style={{ ...styles.termValue, ...(highlight ? styles.termValueHighlight : {}) }}>
        {value}
      </TableCell>
    </TableRow>
  );
}

// ── Contingency row ───────────────────────────────────────────────────────────

function ContingencyRow({
  type,
  description,
  daysToRemove,
  status,
  highlight,
}: {
  type: string;
  description: string;
  daysToRemove: number;
  status: string;
  highlight: boolean;
}) {
  const statusColor =
    status === 'satisfied'
      ? 'var(--color-success)'
      : status === 'removed'
        ? 'var(--color-text-dim)'
        : 'var(--color-warn)';

  return (
    <TableRow>
      <TableCell
        style={{
          ...styles.td,
          fontWeight: 'var(--font-weight-semibold)',
          color: highlight ? 'var(--color-attorney)' : 'var(--color-text)',
        }}
      >
        {type}
        {highlight && (
          <span style={styles.legalTagWrap}>
            <Badge variant="outline" tone="attorney">Legal</Badge>
          </span>
        )}
      </TableCell>
      <TableCell style={styles.td}>{description}</TableCell>
      <TableCell style={{ ...styles.td, textAlign: 'center' as const, color: 'var(--color-text-muted)' }}>
        {daysToRemove}d
      </TableCell>
      <TableCell style={{ ...styles.td, color: statusColor, fontWeight: 'var(--font-weight-semibold)' }}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </TableCell>
    </TableRow>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface LOITrackerProps {
  loi: LoiProjectedView;
}

export function LOITracker({ loi }: LOITrackerProps) {
  const expirationLabel = loi.expirationDate
    ? (() => {
        const days = daysUntil(loi.expirationDate);
        if (loi.status === 'signed') {
          return `Signed ${loi.signedDate ? fmtDate(loi.signedDate) : ''}`;
        }
        if (days < 0) return `Expired ${Math.abs(days)}d ago`;
        if (days === 0) return 'Expires today';
        return `Expires in ${days} days (${fmtDate(loi.expirationDate)})`;
      })()
    : null;

  const closingDateLabel = loi.closingDateTarget
    ? (() => {
        const days = daysUntil(loi.closingDateTarget);
        const label = fmtDate(loi.closingDateTarget);
        return days > 0 ? `${label} (${days} days)` : label;
      })()
    : '—';

  const contingentsOutstanding = loi.contingencies.filter(
    (c) => c.status === 'pending',
  ).length;

  return (
    <div style={styles.root}>
      {/* ── Status header ── */}
      <div style={styles.statusHeader}>
        <div style={styles.statusLeft}>
          <Badge variant="outline" tone={getStatusTone(loi.status)}>
            {LOI_STATUS_LABELS[loi.status]}
          </Badge>
          {expirationLabel && (
            <span style={styles.expirationNote}>{expirationLabel}</span>
          )}
        </div>
        {loi.canDownload && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.alert('LOI download — not wired in prototype')}
          >
            &#128196; Download LOI
          </Button>
        )}
      </div>

      {/* ── Summary metrics ── */}
      <div style={styles.metricsRow}>
        <MetricTile label="Purchase Price" value={loi.purchasePrice} />
        <div style={styles.metricDivider} />
        <MetricTile label="EMD" value={loi.emd} />
        <div style={styles.metricDivider} />
        <div style={styles.metricItem}>
          <span style={styles.metricLabel}>EMD Status</span>
          <span style={styles.metricValue}>{EMD_STATUS_LABELS[loi.emdStatus] ?? loi.emdStatus}</span>
        </div>
        <div style={styles.metricDivider} />
        <div style={styles.metricItem}>
          <span style={styles.metricLabel}>Target Close</span>
          <span style={styles.metricValue}>{closingDateLabel}</span>
        </div>
        {loi.contingencies.length > 0 && (
          <>
            <div style={styles.metricDivider} />
            <div style={styles.metricItem}>
              <span style={styles.metricLabel}>Contingencies Outstanding</span>
              <span
                style={{
                  ...styles.metricValue,
                  color: contingentsOutstanding > 0 ? 'var(--color-warn)' : 'var(--color-success)',
                }}
              >
                {contingentsOutstanding}/{loi.contingencies.length}
              </span>
            </div>
          </>
        )}
      </div>

      {/* ── Key terms ── */}
      <Card style={styles.sectionCard}>
        <CardHeader style={styles.cardHeader}>
          <h4 data-slot="card-title" style={styles.sectionTitle}>Key Terms</h4>
        </CardHeader>
        <CardContent style={styles.cardContent}>
          <Table style={styles.termTable}>
            <TableBody>
              <KeyTermRow label="Purchase Price" value={<MoneyFigure value={loi.purchasePrice} />} />
              <KeyTermRow
                label="EMD Amount"
                value={`${fmtCurrency(loi.emd)} · ${EMD_STATUS_LABELS[loi.emdStatus] ?? loi.emdStatus}`}
              />
              {loi.closingDateTarget && (
                <KeyTermRow label="Closing Date Target" value={closingDateLabel} />
              )}
              {loi.sellerCarryback !== undefined && loi.sellerCarryback > 0 && (
                <KeyTermRow
                  label="Seller Carryback"
                  value={<MoneyFigure value={loi.sellerCarryback} />}
                />
              )}
              {loi.status === 'signed' && loi.signedDate && (
                <KeyTermRow label="Signed Date" value={fmtDate(loi.signedDate)} />
              )}
              {loi.expirationDate && loi.status !== 'signed' && (
                <KeyTermRow label="Expiration Date" value={fmtDate(loi.expirationDate)} />
              )}
            </TableBody>
          </Table>
          {loi.assumptions && (
            <div style={styles.assumptionsBox}>
              <p style={styles.assumptionsLabel}>Assumptions</p>
              <p style={styles.assumptionsText}>{loi.assumptions}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Contingencies ── */}
      {loi.contingencies.length > 0 && (
        <Card style={styles.sectionCard}>
          <CardHeader style={styles.cardHeader}>
            <h4 data-slot="card-title" style={styles.sectionTitle}>
              Contingencies
              {loi.highlightLegalTerms && (
                <span style={styles.legalViewNote}>— Legal view (filtered)</span>
              )}
            </h4>
          </CardHeader>
          <CardContent style={styles.cardContent}>
            <Table style={styles.table}>
              <TableHeader>
                <TableRow>
                  {['Type', 'Description', 'Period', 'Status'].map((h) => (
                    <TableHead key={h} style={styles.th}>{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loi.contingencies.map((c) => (
                  <ContingencyRow
                    key={c.type}
                    type={c.type}
                    description={c.description}
                    daysToRemove={c.daysToRemove}
                    status={c.status}
                    highlight={loi.highlightLegalTerms && c.isLegalTerm}
                  />
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ── Amendment / version history ── */}
      {loi.versions !== undefined && loi.versions.length > 0 && (
        <Card style={styles.sectionCard}>
          <CardHeader style={styles.cardHeader}>
            <h4 data-slot="card-title" style={styles.sectionTitle}>Amendment History</h4>
          </CardHeader>
          <CardContent style={styles.cardContent}>
            <div style={styles.versionList}>
              {loi.versions.map((v) => (
                <div key={v.versionNumber} style={styles.versionItem}>
                  <div style={styles.versionHeader}>
                    <span style={styles.versionLabel}>Version {v.versionNumber}</span>
                    <span style={styles.versionDate}>{fmtDate(v.date)}</span>
                    <span style={styles.versionPrice}>
                      <MoneyFigure value={v.purchasePrice} />
                    </span>
                  </div>
                  <p style={styles.versionFrom}>{v.fromParty}</p>
                  <p style={styles.versionSummary}>{v.summary}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Negotiation tracker ── */}
      {loi.negotiationTrack !== undefined && loi.negotiationTrack.length > 0 && (
        <Card style={styles.sectionCard}>
          <CardHeader style={styles.cardHeader}>
            <h4 data-slot="card-title" style={styles.sectionTitle}>Negotiation Tracker</h4>
          </CardHeader>
          <CardContent style={styles.cardContent}>
            <div style={styles.negotiationList}>
              {loi.negotiationTrack.map((item, i) => (
                <div key={i} style={styles.negotiationItem}>
                  <div
                    style={{
                      ...styles.negotiationDot,
                      background: NEGOTIATION_ACTION_COLORS[item.action] ?? 'var(--color-text-dim)',
                    }}
                  />
                  <div style={styles.negotiationContent}>
                    <div style={styles.negotiationHeader}>
                      <span style={styles.negotiationParty}>{item.party}</span>
                      <span
                        style={{
                          ...styles.negotiationAction,
                          color: NEGOTIATION_ACTION_COLORS[item.action] ?? 'var(--color-text-muted)',
                        }}
                      >
                        {item.action.charAt(0).toUpperCase() + item.action.slice(1)}
                      </span>
                      <span style={styles.negotiationDate}>{fmtDate(item.date)}</span>
                    </div>
                    {item.note && (
                      <p style={styles.negotiationNote}>{item.note}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  root: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-lg)',
  },
  statusHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
    flexWrap: 'wrap' as const,
  },
  statusLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-md)',
    flexWrap: 'wrap' as const,
  },
  expirationNote: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
  },
  metricsRow: {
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
  metricItem: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-2xs)',
    flexShrink: 0,
  },
  metricLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  metricValue: {
    fontSize: 'var(--font-size-md)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
  },
  metricDivider: {
    width: '1px',
    height: 'var(--space-7)',
    background: 'var(--color-border)',
    flexShrink: 0,
  },
  sectionCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    padding: 'var(--spacing-md)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-sm)',
  },
  cardHeader: {
    padding: 0,
  },
  cardContent: {
    padding: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-sm)',
  },
  sectionTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: '0 0 var(--spacing-sm)',
    paddingBottom: 'var(--spacing-sm)',
    borderBottom: '1px solid var(--color-border-soft)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
  },
  legalViewNote: {
    fontSize: 'var(--font-size-2xs)',
    fontWeight: 'var(--font-weight-normal)',
    color: 'var(--color-attorney)',
    fontStyle: 'italic' as const,
    letterSpacing: '0',
    textTransform: 'none' as const,
  },
  termTable: {
    width: '100%',
    borderCollapse: 'collapse' as const,
  },
  termLabel: {
    padding: 'var(--spacing-xs) var(--spacing-sm)',
    fontSize: 'var(--font-size-2xs)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-dim)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
    width: '40%',
    borderBottom: '1px solid var(--color-border-soft)',
    verticalAlign: 'top' as const,
  },
  termValue: {
    padding: 'var(--spacing-xs) var(--spacing-sm)',
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text)',
    borderBottom: '1px solid var(--color-border-soft)',
    fontVariantNumeric: 'tabular-nums',
  },
  termValueHighlight: {
    color: 'var(--color-attorney)',
    fontWeight: 'var(--font-weight-semibold)',
  },
  assumptionsBox: {
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border-soft)',
    borderRadius: 'var(--radius-sm)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
  },
  assumptionsLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-dim)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-caps)',
    margin: '0 0 var(--spacing-2xs)',
  },
  assumptionsText: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    lineHeight: 1.5,
    margin: 0,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
  },
  th: {
    padding: 'var(--spacing-xs) var(--spacing-sm)',
    textAlign: 'left' as const,
    fontSize: 'var(--font-size-2xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
    borderBottom: '1px solid var(--color-border)',
  },
  td: {
    padding: 'var(--spacing-xs) var(--spacing-sm)',
    color: 'var(--color-text)',
    borderBottom: '1px solid var(--color-border-soft)',
    fontSize: 'var(--font-size-sm)',
    fontVariantNumeric: 'tabular-nums',
  },
  legalTagWrap: {
    display: 'inline-flex',
    marginLeft: 'var(--spacing-2xs)',
    verticalAlign: 'middle' as const,
  },
  versionList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-sm)',
  },
  versionItem: {
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border-soft)',
    borderRadius: 'var(--radius-sm)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
  },
  versionHeader: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap' as const,
    marginBottom: 'var(--spacing-2xs)',
  },
  versionLabel: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
  },
  versionDate: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-dim)',
  },
  versionPrice: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-muted)',
    fontVariantNumeric: 'tabular-nums',
    marginLeft: 'auto',
  },
  versionFrom: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-dim)',
    margin: '0 0 var(--spacing-2xs)',
  },
  versionSummary: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    lineHeight: 1.4,
    margin: 0,
  },
  negotiationList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0',
  },
  negotiationItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 'var(--spacing-sm)',
    paddingBottom: 'var(--spacing-sm)',
  },
  // Shape geometry — status dot; no DS dot/event-list primitive yet
  // (see forward sensor in the conformance test).
  negotiationDot: {
    width: 'var(--space-2)',
    height: 'var(--space-2)',
    borderRadius: '50%',
    flexShrink: 0,
    marginTop: 'var(--spacing-xs)',
  },
  negotiationContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-2xs)',
  },
  negotiationHeader: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap' as const,
  },
  negotiationParty: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
  },
  negotiationAction: {
    fontSize: 'var(--font-size-2xs)',
    fontWeight: 'var(--font-weight-semibold)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
  },
  negotiationDate: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-dim)',
    marginLeft: 'auto',
  },
  negotiationNote: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    lineHeight: 1.4,
    margin: 0,
  },
} as const;
