/**
 * CapitalCallTracker — capital call schedule for the Capital Raise surface.
 *
 * Sponsor view: all capital calls, "Issue Capital Call" button, mark-paid action.
 * LP view: only calls addressed to them, "Pay Now" action.
 *
 * Receives pre-filtered data from CapitalRaiseProjection — does NOT branch
 * on viewer.role to decide visibility.
 */
import { useState } from 'react';
import { Card, Badge, Button, MoneyFigure, type BadgeTone } from '@rede/design-system';
import { type DealCapitalCall } from '@/schemas/DealCapitalCall';
import { type Party } from '@/schemas/Party';

// ── Status display config ─────────────────────────────────────────────────────

type CallStatus = DealCapitalCall['status'];

interface StatusConfig {
  label: string;
  tone: BadgeTone | 'none';
}

const CALL_STATUS_CONFIG: Record<CallStatus, StatusConfig> = {
  'pending-issue': { label: 'Not Issued', tone: 'none' },
  'pending':       { label: 'Pending',    tone: 'info' },
  'paid':          { label: 'Paid',       tone: 'success' },
  'overdue':       { label: 'Overdue',    tone: 'danger' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

// ── Issue Capital Call Modal (Sponsor) ────────────────────────────────────────

function IssueCallModal({ onClose }: { onClose: () => void }) {
  return (
    <div style={styles.modalOverlay} role="dialog" aria-modal="true" aria-label="Issue Capital Call">
      <div style={styles.modalCard}>
        <div style={styles.modalHeader}>
          <h3 style={styles.modalTitle}>Issue Capital Call</h3>
          <Button type="button" onClick={onClose} variant="ghost" size="icon-sm" aria-label="Close">
            ✕
          </Button>
        </div>
        <div style={styles.modalBody}>
          <p style={styles.modalNote}>
            In production, this form would collect: amount per LP, due date, recipient LPs,
            and wire instructions. For this prototype, capital calls are seeded in the fixture.
          </p>
          <div style={styles.formRow}>
            <label style={styles.formLabel}>Amount per LP</label>
            <input style={styles.formInput} type="text" placeholder="e.g. $50,000" readOnly />
          </div>
          <div style={styles.formRow}>
            <label style={styles.formLabel}>Due Date</label>
            <input style={styles.formInput} type="date" readOnly />
          </div>
        </div>
        <div style={styles.modalFooter}>
          <Button type="button" onClick={onClose} variant="outline">Cancel</Button>
          <Button type="button" onClick={onClose} variant="default">
            Issue Call (Prototype)
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Pay Now Modal (LP) ────────────────────────────────────────────────────────

function PayNowModal({ call, onClose }: { call: DealCapitalCall; onClose: () => void }) {
  return (
    <div style={styles.modalOverlay} role="dialog" aria-modal="true" aria-label="Pay Capital Call">
      <div style={styles.modalCard}>
        <div style={styles.modalHeader}>
          <h3 style={styles.modalTitle}>Capital Call #{call.callNumber} — Payment Details</h3>
          <Button type="button" onClick={onClose} variant="ghost" size="icon-sm" aria-label="Close">
            ✕
          </Button>
        </div>
        <div style={styles.modalBody}>
          <div style={styles.payRow}>
            <span style={styles.payLabel}>Amount Due</span>
            <MoneyFigure value={call.amountPerLp} className="text-sm" />
          </div>
          <div style={styles.payRow}>
            <span style={styles.payLabel}>Due Date</span>
            <span style={styles.payValue}>{formatDate(call.dueDate)}</span>
          </div>
          <div style={styles.payRow}>
            <span style={styles.payLabel}>Wire To</span>
            <span style={styles.payValue}>Westbridge Capital Partners LLC</span>
          </div>
          <div style={styles.payRow}>
            <span style={styles.payLabel}>Bank</span>
            <span style={styles.payValue}>First National Bank of Oklahoma</span>
          </div>
          <div style={styles.payRow}>
            <span style={styles.payLabel}>ABA Routing</span>
            <span style={styles.payValue}>103000648</span>
          </div>
          <div style={styles.payRow}>
            <span style={styles.payLabel}>Account No.</span>
            <span style={styles.payValue}>••••••••1847 (contact Sponsor for full number)</span>
          </div>
          {call.notes !== undefined && (
            <div style={styles.payNotes}>
              <span style={styles.payLabel}>Notes</span>
              <p style={styles.payNotesText}>{call.notes}</p>
            </div>
          )}
        </div>
        <div style={styles.modalFooter}>
          <Button type="button" onClick={onClose} variant="outline">Close</Button>
        </div>
      </div>
    </div>
  );
}

// ── Props ─────────────────────────────────────────────────────────────────────

export interface CapitalCallTrackerProps {
  calls: DealCapitalCall[];
  parties: Party[];
  canSponsorAct: boolean;
  canLpAct: boolean;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function CapitalCallTracker({
  calls,
  parties,
  canSponsorAct,
  canLpAct,
}: CapitalCallTrackerProps) {
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [payCall, setPayCall] = useState<DealCapitalCall | null>(null);

  const partyMap = new Map(parties.map((p) => [p.id, p]));

  return (
    <div style={styles.root}>
      {/* ── Header row ── */}
      <div style={styles.sectionHeader}>
        <div>
          <h3 style={styles.sectionTitle}>Capital Call Schedule</h3>
          <p style={styles.sectionSubtitle}>
            {calls.length} call{calls.length !== 1 ? 's' : ''} scheduled
          </p>
        </div>
        {canSponsorAct && (
          <Button
            type="button"
            variant="default"
            onClick={() => setIsIssueModalOpen(true)}
          >
            + Issue Capital Call
          </Button>
        )}
      </div>

      {/* ── Empty state ── */}
      {calls.length === 0 && (
        <div style={styles.emptyState}>
          <p style={styles.emptyText}>
            {canSponsorAct
              ? 'No capital calls issued yet. Use the button above to issue your first call.'
              : 'No capital calls have been addressed to you yet.'}
          </p>
        </div>
      )}

      {/* ── Call cards ── */}
      {calls.length > 0 && (
        <Card className="gap-0 overflow-hidden py-0">
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={{ ...styles.th, ...styles.thCenter }}>Call #</th>
                <th style={{ ...styles.th, ...styles.thLeft }}>Issued</th>
                <th style={{ ...styles.th, ...styles.thLeft }}>Due Date</th>
                <th style={{ ...styles.th, ...styles.thRight }}>Amount / LP</th>
                {canSponsorAct && (
                  <th style={{ ...styles.th, ...styles.thLeft }}>Recipients</th>
                )}
                <th style={{ ...styles.th, ...styles.thCenter }}>Status</th>
                <th style={{ ...styles.th, ...styles.thLeft }}>Paid</th>
                <th style={{ ...styles.th, ...styles.thCenter }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {calls.map((call) => {
                const cfg = CALL_STATUS_CONFIG[call.status];
                const recipients = call.recipientLpIds
                  .map((id) => partyMap.get(id)?.firmName ?? id)
                  .join(', ');

                return (
                  <tr key={call.id} style={styles.tr}>
                    <td style={{ ...styles.td, ...styles.tdCenter }}>
                      <span style={styles.callNumber}>#{call.callNumber}</span>
                    </td>
                    <td style={{ ...styles.td, ...styles.tdLeft }}>
                      <span style={styles.dateText}>{formatDate(call.issuedAt)}</span>
                    </td>
                    <td style={{ ...styles.td, ...styles.tdLeft }}>
                      <span style={styles.dateText}>{formatDate(call.dueDate)}</span>
                    </td>
                    <td style={{ ...styles.td, ...styles.tdRight }}>
                      <MoneyFigure value={call.amountPerLp} className="text-sm" />
                    </td>
                    {canSponsorAct && (
                      <td style={{ ...styles.td, ...styles.tdLeft }}>
                        <span style={styles.recipients}>{recipients}</span>
                      </td>
                    )}
                    <td style={{ ...styles.td, ...styles.tdCenter }}>
                      {cfg.tone === 'none' ? (
                        <Badge variant="outline">{cfg.label}</Badge>
                      ) : (
                        <Badge tone={cfg.tone}>{cfg.label}</Badge>
                      )}
                    </td>
                    <td style={{ ...styles.td, ...styles.tdLeft }}>
                      <span style={styles.dateText}>{formatDate(call.paidAt)}</span>
                    </td>
                    <td style={{ ...styles.td, ...styles.tdCenter }}>
                      {canLpAct && call.status === 'pending' && (
                        <Button
                          type="button"
                          variant="default"
                          size="xs"
                          onClick={() => setPayCall(call)}
                        >
                          Pay Now
                        </Button>
                      )}
                      {canSponsorAct && call.status === 'pending' && (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            // Prototype: no mutation; would call PATCH /api/deals/:id/capital-calls/:callId
                          }}
                        >
                          Mark Paid
                        </Button>
                      )}
                      {call.status === 'paid' && (
                        <span style={styles.paidCheck}>&#10003; Confirmed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* ── Modals ── */}
      {isIssueModalOpen && (
        <IssueCallModal onClose={() => setIsIssueModalOpen(false)} />
      )}
      {payCall !== null && (
        <PayNowModal call={payCall} onClose={() => setPayCall(null)} />
      )}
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
  sectionHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
  },
  sectionTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: 0,
  },
  sectionSubtitle: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    margin: 'var(--spacing-xs) 0 0',
  },
  emptyState: {
    padding: 'var(--spacing-xl)',
    textAlign: 'center' as const,
    background: 'var(--color-surface)',
    borderRadius: 'var(--radius)',
    border: '1px solid var(--color-border)',
  },
  emptyText: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-dim)',
    margin: 0,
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
  thLeft:   { textAlign: 'left'   as const },
  thRight:  { textAlign: 'right'  as const },
  thCenter: { textAlign: 'center' as const },
  tr: {
    borderBottom: '1px solid var(--color-border-soft)',
  },
  td: {
    padding: 'var(--spacing-sm) var(--spacing-md)',
    verticalAlign: 'middle' as const,
  },
  tdLeft:   { textAlign: 'left'   as const },
  tdRight:  { textAlign: 'right'  as const },
  tdCenter: { textAlign: 'center' as const },
  callNumber: {
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    fontSize: 'var(--font-size-base)',
  },
  dateText: {
    color: 'var(--color-text-muted)',
    fontSize: 'var(--font-size-sm)',
    whiteSpace: 'nowrap' as const,
  },
  recipients: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
  },
  paidCheck: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-success)',
    fontWeight: 'var(--font-weight-semibold)',
  },
  // Modal styles
  modalOverlay: {
    position: 'fixed' as const,
    inset: 0,
    // R3: overlay scrim — no --color-overlay token in tokens.css
    background: 'rgba(0, 0, 0, 0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 200,
  },
  modalCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow-3)',
    // R3: modal dialog sizing — dimensional geometry, no DS size token
    minWidth: '360px',
    maxWidth: '500px',
    width: '100%',
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 'var(--spacing-md) var(--spacing-lg)',
    borderBottom: '1px solid var(--color-border)',
  },
  modalTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: 0,
  },
  modalBody: {
    padding: 'var(--spacing-lg)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  modalNote: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    fontStyle: 'italic' as const,
    margin: 0,
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'var(--color-surface-2)',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--color-border)',
    // R3: no --line-height token in tokens.css
    lineHeight: 1.5,
  },
  formRow: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-xs)',
  },
  formLabel: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-muted)',
  },
  formInput: {
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text)',
    fontFamily: 'var(--font-sans)',
    outline: 'none',
  },
  modalFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 'var(--spacing-sm)',
    padding: 'var(--spacing-md) var(--spacing-lg)',
    borderTop: '1px solid var(--color-border)',
  },
  payRow: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
  },
  payLabel: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    whiteSpace: 'nowrap' as const,
    // R3: label column min width — dimensional geometry, no DS size token
    minWidth: '110px',
  },
  payValue: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text)',
    fontWeight: 'var(--font-weight-semibold)',
    textAlign: 'right' as const,
  },
  payNotes: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-xs)',
    marginTop: 'var(--spacing-sm)',
  },
  payNotesText: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    // R3: no --line-height token in tokens.css
    lineHeight: 1.5,
    margin: 0,
  },
} as const;
