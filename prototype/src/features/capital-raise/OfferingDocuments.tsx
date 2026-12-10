/**
 * OfferingDocuments — PPM, subscription agreement, and related LP offering docs.
 *
 * Sponsor view: full list + Upload button + version visibility.
 * LP view: read-only download links + e-sign link for subscription agreement.
 *
 * Receives pre-filtered data from CapitalRaiseProjection.
 */
import { Card, Badge, Button, EmptyState, type BadgeTone } from '@rede/design-system';
import { type OfferingDocument, type OfferingDocumentType } from '@/schemas/OfferingDocument';

// ── Document type display config ──────────────────────────────────────────────

interface DocTypeConfig {
  label: string;
  tone: BadgeTone | 'none';
}

const DOC_TYPE_CONFIG: Record<OfferingDocumentType, DocTypeConfig> = {
  'ppm':                    { label: 'PPM',           tone: 'attorney' },
  'subscription-agreement': { label: 'Subscription',  tone: 'sponsor' },
  'capital-call-instructions': { label: 'Call Instructions', tone: 'lender' },
  'investor-accreditation': { label: 'Accreditation', tone: 'broker' },
  'k1':                     { label: 'K-1',           tone: 'title' },
  'other':                  { label: 'Other',         tone: 'none' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function formatSize(kb: number): string {
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(1)} MB`;
  }
  return `${kb} KB`;
}

// ── Props ─────────────────────────────────────────────────────────────────────

export interface OfferingDocumentsProps {
  documents: OfferingDocument[];
  canSponsorAct: boolean;
  canLpAct: boolean;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function OfferingDocuments({
  documents,
  canSponsorAct,
  canLpAct,
}: OfferingDocumentsProps) {
  const currentDocs = canSponsorAct
    ? documents
    : documents.filter((d) => d.isCurrentVersion);

  return (
    <div style={styles.root}>
      {/* ── Header row ── */}
      <div style={styles.sectionHeader}>
        <div>
          <h3 data-slot="card-title" style={styles.sectionTitle}>Offering Documents</h3>
          <p style={styles.sectionSubtitle}>
            {currentDocs.length} document{currentDocs.length !== 1 ? 's' : ''} available
          </p>
        </div>
        {canSponsorAct && (
          <Button
            type="button"
            variant="default"
            onClick={() => {
              // Prototype: no real upload. Would open file picker + POST /api/deals/:id/offering-documents
            }}
          >
            + Upload Document
          </Button>
        )}
      </div>

      {/* ── Empty state ── */}
      {currentDocs.length === 0 && (
        <EmptyState title="No offering documents available yet." />
      )}

      {/* ── Document list ── */}
      {currentDocs.length > 0 && (
        <Card className="gap-0 overflow-hidden py-0">
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={{ ...styles.th, ...styles.thLeft }}>Document Name</th>
                <th style={{ ...styles.th, ...styles.thCenter }}>Type</th>
                <th style={{ ...styles.th, ...styles.thCenter }}>Version</th>
                <th style={{ ...styles.th, ...styles.thLeft }}>Uploaded</th>
                <th style={{ ...styles.th, ...styles.thRight }}>Size</th>
                <th style={{ ...styles.th, ...styles.thCenter }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentDocs.map((doc) => {
                const typeCfg = DOC_TYPE_CONFIG[doc.type];

                return (
                  <tr key={doc.id} style={styles.tr}>
                    <td style={{ ...styles.td, ...styles.tdLeft }}>
                      <span style={styles.docName}>{doc.name}</span>
                    </td>
                    <td style={{ ...styles.td, ...styles.tdCenter }}>
                      {typeCfg.tone === 'none' ? (
                        <Badge variant="outline">{typeCfg.label}</Badge>
                      ) : (
                        <Badge tone={typeCfg.tone}>{typeCfg.label}</Badge>
                      )}
                    </td>
                    <td style={{ ...styles.td, ...styles.tdCenter }}>
                      <span style={styles.versionText}>
                        {doc.version ?? 'v1'}
                        {doc.isCurrentVersion && (
                          <Badge tone="success">current</Badge>
                        )}
                      </span>
                    </td>
                    <td style={{ ...styles.td, ...styles.tdLeft }}>
                      <span style={styles.dateText}>{formatDate(doc.uploadedAt)}</span>
                    </td>
                    <td style={{ ...styles.td, ...styles.tdRight }}>
                      <span style={styles.sizeText}>{formatSize(doc.sizeKb)}</span>
                    </td>
                    <td style={{ ...styles.td, ...styles.tdCenter }}>
                      <div style={styles.actionGroup}>
                        {/* Download link — mocked for prototype */}
                        <Button asChild variant="outline" size="xs">
                          <a
                            href="#"
                            onClick={(e) => e.preventDefault()}
                            title={`Download ${doc.name}`}
                          >
                            &#8681; Download
                          </a>
                        </Button>

                        {/* E-sign link — LP only, for docs that require it */}
                        {canLpAct && doc.requiresESign && (
                          <Button asChild variant="outline" size="xs">
                            <a
                              href="https://app.docusign.com/"
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Sign via DocuSign"
                            >
                              &#9998; E-Sign
                            </a>
                          </Button>
                        )}

                        {/* Sponsor: mark active / manage versions */}
                        {canSponsorAct && !doc.isCurrentVersion && (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              // Prototype: would call PATCH /api/deals/:id/offering-documents/:id
                            }}
                          >
                            Set Active
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* ── LP note ── */}
      {canLpAct && (
        <p style={styles.lpNote}>
          Documents marked with E-Sign require your signature before capital is called.
          All downloads are PDFs unless otherwise noted.
        </p>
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
  docName: {
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    lineHeight: 1.3,
  },
  versionText: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 'var(--spacing-xs)',
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
  },
  dateText: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    whiteSpace: 'nowrap' as const,
  },
  sizeText: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    fontVariantNumeric: 'tabular-nums',
  },
  actionGroup: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap' as const,
    justifyContent: 'center',
  },
  lpNote: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    fontStyle: 'italic' as const,
    margin: 0,
    lineHeight: 1.5,
  },
} as const;
