/**
 * VersionHistory — Modal timeline of SDA versions.
 *
 * Triggered from the version badge in SDAViewer. Displays a vertical
 * timeline of all versions visible to the current viewer, with key
 * metric deltas. Clicking a version notifies the parent to switch
 * SDAViewer to that version.
 */
import { type SDAVersion } from '@/schemas/SDAModel';
import { type Party } from '@/schemas/Party';
import { formatPercent, formatRatio } from '@/lib/format';

// ── Props ────────────────────────────────────────────────────────────────────

export interface VersionHistoryProps {
  versions: SDAVersion[];
  /** The currently active/selected version number */
  activeVersionNumber: number;
  /** Party list for resolving createdByPartyId → name */
  parties: Party[];
  /** Called when the user selects a version to view */
  onSelectVersion: (version: SDAVersion) => void;
  /** Called to close the modal */
  onClose: () => void;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function resolveCreatedBy(partyId: string, parties: Party[]): string {
  const party = parties.find((p) => p.id === partyId);
  if (party === undefined) return 'Unknown';
  return party.personName;
}

/** Compute a short delta string comparing two consecutive versions. */
function buildDeltaLabel(
  prev: SDAVersion | undefined,
  curr: SDAVersion,
): string | null {
  if (prev === undefined) return null;
  const irrDelta = curr.outputs.leveragedIrr - prev.outputs.leveragedIrr;
  const emDelta = curr.outputs.equityMultiple - prev.outputs.equityMultiple;

  const parts: string[] = [];
  if (Math.abs(irrDelta) >= 0.001) {
    const sign = irrDelta > 0 ? '+' : '';
    parts.push(`IRR ${formatPercent(prev.outputs.leveragedIrr * 100, 1)} → ${formatPercent(curr.outputs.leveragedIrr * 100, 1)} (${sign}${formatPercent(irrDelta * 100, 1)})`);
  }
  if (Math.abs(emDelta) >= 0.01) {
    const sign = emDelta > 0 ? '+' : '';
    parts.push(`EM ${formatRatio(prev.outputs.equityMultiple, 2)} → ${formatRatio(curr.outputs.equityMultiple, 2)} (${sign}${formatRatio(Math.abs(emDelta), 2)})`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

function versionStatusLabel(v: SDAVersion): string {
  if (v.isLenderUnderwriting) return 'Lender UW';
  return 'Sponsor';
}

function versionStatusColor(v: SDAVersion): string {
  return v.isLenderUnderwriting ? 'var(--color-lender)' : 'var(--color-sponsor)';
}

// ── Main component ────────────────────────────────────────────────────────────

export function VersionHistory({
  versions,
  activeVersionNumber,
  parties,
  onSelectVersion,
  onClose,
}: VersionHistoryProps) {
  // Sort oldest → newest for the timeline (top = earliest)
  const sorted = [...versions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  function handleBackdropClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }

  return (
    /* Backdrop */
    <div
      style={styles.backdrop}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label="SDA Version History"
    >
      {/* Modal card */}
      <div style={styles.modal}>
        {/* Header */}
        <div style={styles.modalHeader}>
          <div>
            <h2 style={styles.modalTitle}>SDA Version History</h2>
            <p style={styles.modalSubtitle}>
              {sorted.length} version{sorted.length !== 1 ? 's' : ''} &mdash; click a version to view it
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={styles.closeBtn}
            aria-label="Close version history"
          >
            &times;
          </button>
        </div>

        {/* Timeline */}
        <div style={styles.timeline}>
          {sorted.map((version, index) => {
            const prev = index > 0 ? sorted[index - 1] : undefined;
            const delta = buildDeltaLabel(prev, version);
            const isActive = version.versionNumber === activeVersionNumber;
            const createdBy = resolveCreatedBy(version.createdByPartyId, parties);

            return (
              <div key={version.versionNumber} style={styles.timelineItemWrapper}>
                {/* Connector line */}
                {index < sorted.length - 1 && (
                  <div style={styles.connector} />
                )}

                {/* Node dot */}
                <div
                  style={{
                    ...styles.nodeDot,
                    background: isActive ? 'var(--color-accent)' : 'var(--color-surface-3)',
                    border: isActive
                      ? '2px solid var(--color-accent)'
                      : '2px solid var(--color-border)',
                  }}
                />

                {/* Version card */}
                <button
                  type="button"
                  onClick={() => onSelectVersion(version)}
                  style={{
                    ...styles.versionCard,
                    ...(isActive ? styles.versionCardActive : {}),
                  }}
                  aria-pressed={isActive}
                  aria-label={`View SDA version ${version.versionNumber}`}
                >
                  <div style={styles.versionCardTop}>
                    <div style={styles.versionMeta}>
                      <span style={styles.versionNumber}>v{version.versionNumber}</span>
                      <span style={styles.versionDate}>{formatDate(version.createdAt)}</span>
                    </div>
                    <div style={styles.versionBadges}>
                      <span
                        style={{
                          ...styles.statusChip,
                          color: versionStatusColor(version),
                          borderColor: versionStatusColor(version),
                        }}
                      >
                        {versionStatusLabel(version)}
                      </span>
                      <span
                        style={{
                          ...styles.scenarioChip,
                        }}
                      >
                        {version.scenario}
                      </span>
                    </div>
                  </div>

                  {/* Key metrics snapshot */}
                  <div style={styles.metricsRow}>
                    <span style={styles.metricPill}>
                      IRR {formatPercent(version.outputs.leveragedIrr * 100, 1)}
                    </span>
                    <span style={styles.metricPill}>
                      EM {formatRatio(version.outputs.equityMultiple, 2)}
                    </span>
                    <span style={styles.metricPill}>
                      DSCR {formatRatio(version.outputs.stabilizedDscr, 2)}
                    </span>
                  </div>

                  {/* Delta vs previous */}
                  {delta !== null && (
                    <p style={styles.deltaText}>{delta}</p>
                  )}

                  {/* Notes */}
                  {version.notes !== undefined && (
                    <p style={styles.notesText}>
                      <span style={styles.notesAuthor}>{createdBy}:</span>{' '}
                      {version.notes}
                    </p>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  backdrop: {
    position: 'fixed' as const,
    inset: 0,
    background: 'color-mix(in srgb, var(--color-bg) 20%, transparent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
    padding: 'var(--spacing-lg)',
  },
  modal: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    width: '100%',
    maxWidth: '540px',
    maxHeight: '80vh',
    display: 'flex',
    flexDirection: 'column' as const,
    boxShadow: 'var(--shadow-3)',
    overflow: 'hidden',
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: 'var(--spacing-md) var(--spacing-lg)',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
    gap: 'var(--spacing-md)',
  },
  modalTitle: {
    fontSize: 'var(--font-size-lg)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: 0,
    lineHeight: 1.2,
  },
  modalSubtitle: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    margin: 'var(--spacing-2xs) 0 0',
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontSize: 'var(--font-size-lg)',
    lineHeight: 1,
    color: 'var(--color-text-muted)',
    padding: 'var(--spacing-xs)',
    flexShrink: 0,
    fontFamily: 'var(--font-sans)',
  },
  timeline: {
    padding: 'var(--spacing-lg)',
    overflowY: 'auto' as const,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 0,
  },
  timelineItemWrapper: {
    display: 'flex',
    flexDirection: 'row' as const,
    position: 'relative' as const,
    paddingLeft: '28px' /* structural geometry, not a design token */,
    paddingBottom: 'var(--spacing-md)',
  },
  connector: {
    position: 'absolute' as const,
    left: '7px' /* structural geometry, not a design token */,
    top: '16px' /* structural geometry, not a design token */,
    bottom: 0,
    width: '2px' /* structural geometry, not a design token */,
    background: 'var(--color-border)',
    zIndex: 0,
  },
  nodeDot: {
    position: 'absolute' as const,
    left: 0 /* structural geometry, not a design token */,
    top: '12px' /* structural geometry, not a design token */,
    width: '16px' /* structural geometry, not a design token */,
    height: '16px' /* structural geometry, not a design token */,
    borderRadius: '50%',
    zIndex: 1,
    flexShrink: 0,
  },
  versionCard: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-xs)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    textAlign: 'left' as const,
    fontFamily: 'var(--font-sans)',
    transition: 'border-color var(--duration-fast)',
    marginLeft: 'var(--spacing-sm)',
    width: '100%',
  },
  versionCardActive: {
    borderColor: 'var(--color-accent)',
    background: 'var(--color-surface-3)',
  },
  versionCardTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--spacing-sm)',
  },
  versionMeta: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 'var(--spacing-sm)',
  },
  versionNumber: {
    fontSize: 'var(--font-size-md)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
  },
  versionDate: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-dim)',
  },
  versionBadges: {
    display: 'flex',
    gap: 'var(--spacing-xs)',
    flexShrink: 0,
  },
  statusChip: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    padding: 'var(--spacing-2xs) var(--spacing-sm)',
    borderRadius: 'var(--radius-xs)',
    border: '1px solid',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-caps)',
  },
  scenarioChip: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: '500',
    padding: '1px 6px',
    borderRadius: 'var(--radius-xs)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    textTransform: 'capitalize' as const,
  },
  metricsRow: {
    display: 'flex',
    gap: 'var(--spacing-xs)',
    flexWrap: 'wrap' as const,
    marginTop: 'var(--spacing-2xs)',
  },
  metricPill: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: '500',
    color: 'var(--color-text)',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border-soft)',
    borderRadius: 'var(--radius-xs)',
    padding: '1px 6px',
  },
  deltaText: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-success)',
    margin: '2px 0 0',
    fontStyle: 'italic' as const,
  },
  notesText: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-muted)',
    margin: 'var(--spacing-xs) 0 0',
    lineHeight: 1.4,
  },
  notesAuthor: {
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-dim)',
  },
} as const;
