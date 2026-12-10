/**
 * OMUploadArea — Offering Memorandum display component.
 *
 * Displays that an OM file has been received (mock dropzone).
 * No real file upload occurs in the prototype — shows mock file metadata.
 * Per design notes: "File received: Bridgewater Flats OM (2.3 MB)" + upload timestamp.
 */
import { Button, Card } from '@rede/design-system';

// ── Mock file metadata ─────────────────────────────────────────────────────────

const MOCK_OM_FILE = {
  name: 'Bridgewater Flats OM',
  sizeLabel: '2.3 MB',
  uploadedAt: '2025-10-01T09:00:00Z',
} as const;

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ── Main component ────────────────────────────────────────────────────────────

interface OMUploadAreaProps {
  label: string;
  downloadUrl: string | undefined;
}

export function OMUploadArea({ label, downloadUrl }: OMUploadAreaProps) {
  return (
    <div style={styles.root}>
      <h4 style={styles.sectionTitle}>Offering Memorandum</h4>

      {/* ── File received display ── */}
      <Card style={styles.fileCard}>
        <div style={styles.fileCardRow}>
          <div style={styles.fileIconWrap}>
            <span style={styles.fileIcon} aria-hidden="true">&#128196;</span>
          </div>
          <div style={styles.fileMeta}>
            <p style={styles.fileName}>
              File received: {MOCK_OM_FILE.name} ({MOCK_OM_FILE.sizeLabel})
            </p>
            <p style={styles.fileSubtitle}>{label}</p>
            <p style={styles.fileTimestamp}>
              Uploaded {fmtDateTime(MOCK_OM_FILE.uploadedAt)} · Listing broker: Marcus &amp; Millichap
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              downloadUrl
                ? window.alert(`Download: ${downloadUrl}\n(not wired in prototype)`)
                : window.alert('OM not available')
            }
            aria-label="Download Offering Memorandum"
          >
            &#8595; Download OM
          </Button>
        </div>
      </Card>

      {/* ── Dropzone (mock, display only) ── */}
      <div style={styles.dropzone} role="presentation" aria-label="File upload area (mock)">
        <span style={styles.dropzoneIcon}>&#128190;</span>
        <p style={styles.dropzoneText}>
          Drop a new OM version here, or{' '}
          <span style={styles.dropzoneBrowse}>browse</span>
        </p>
        <p style={styles.dropzoneHint}>PDF or DOCX — max 50 MB (prototype: upload disabled)</p>
      </div>
    </div>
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
  fileCard: {
    padding: 'var(--spacing-md)',
    background: 'var(--color-surface-2)',
  },
  fileCardRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-md)',
    flexWrap: 'wrap' as const,
  },
  fileIconWrap: {
    flexShrink: 0,
  },
  fileIcon: {
    fontSize: '32px',
  },
  fileMeta: {
    flex: 1,
    minWidth: '160px',
  },
  fileName: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: '0 0 var(--spacing-2xs)',
  },
  fileSubtitle: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    margin: '0 0 var(--spacing-xs)',
    lineHeight: 1.4,
  },
  fileTimestamp: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-dim)',
    margin: 0,
  },
  dropzone: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 'var(--spacing-xs)',
    padding: 'var(--spacing-lg)',
    border: '2px dashed var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    background: 'var(--color-surface-2)',
    textAlign: 'center' as const,
    cursor: 'not-allowed',
    opacity: 0.7,
  },
  dropzoneIcon: {
    fontSize: '28px',
    opacity: 0.6,
  },
  dropzoneText: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
    margin: 0,
  },
  dropzoneBrowse: {
    color: 'var(--color-accent)',
    fontWeight: 'var(--font-weight-semibold)',
    textDecoration: 'underline',
    cursor: 'not-allowed',
  },
  dropzoneHint: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-dim)',
    margin: 0,
  },
} as const;
