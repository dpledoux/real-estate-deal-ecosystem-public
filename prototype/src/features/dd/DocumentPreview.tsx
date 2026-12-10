/**
 * DocumentPreview — center pane of the DD stage 3-pane layout.
 *
 * Renders a mock document preview (metadata + placeholder), an AI-generated
 * summary box, and a risk flag badge. When no document is selected, shows
 * an empty state with guidance text.
 */
import { Badge, Card, CardContent, CardHeader } from '@rede/design-system';
import { type Document } from '@/schemas/Document';
import { type Party } from '@/schemas/Party';

// ── Props ─────────────────────────────────────────────────────────────────────

interface DocumentPreviewProps {
  document: Document | null;
  /** All parties in the deal — used to resolve uploader name */
  parties: Party[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = Math.round(bytes / 1024);
  if (kb < 1024) return `${kb} KB`;
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `${mb} MB`;
}

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function resolvePartyName(partyId: string, parties: Party[]): string {
  const party = parties.find((p) => p.id === partyId);
  if (!party) return 'Unknown';
  return party.personName ?? party.firmName;
}

function getCategoryLabel(category: Document['category']): string {
  const labels: Record<Document['category'], string> = {
    'offering-memorandum': 'Offering Memorandum',
    'rent-roll': 'Rent Roll',
    't12': 'T-12 Operating Statement',
    'sda-model': 'SDA Model',
    'comp-set': 'Comparable Set',
    'loi': 'Letter of Intent',
    'psa': 'Purchase & Sale Agreement',
    'psa-redline': 'PSA Redline',
    'amendment': 'Amendment',
    'deed': 'Deed',
    'inspection': 'Inspection Report',
    'phase-i-environmental': 'Phase I ESA',
    'phase-ii-environmental': 'Phase II ESA',
    'survey': 'Survey',
    'appraisal': 'Appraisal',
    'lender-term-sheet': 'Lender Term Sheet',
    'loan-commitment': 'Loan Commitment',
    'loan-docs': 'Loan Documents',
    'guarantor-package': 'Guarantor Package',
    'title-commitment': 'Title Commitment',
    'title-policy': 'Title Policy',
    'tax-cert': 'Tax Certificate',
    'wire-instructions': 'Wire Instructions',
    'ppm': 'Private Placement Memo',
    'subscription-agreement': 'Subscription Agreement',
    'capital-call-notice': 'Capital Call Notice',
    'k1': 'K-1',
    'settlement-statement': 'Settlement Statement',
    'coi': 'Certificate of Insurance',
    'operating-report': 'Operating Report',
    'covenant-cert': 'Covenant Certificate',
    'other': 'Document',
  };
  return labels[category] ?? category;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function DocumentPreview({ document, parties }: DocumentPreviewProps) {
  if (document === null) {
    return (
      <div style={styles.previewArea}>
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon} aria-hidden="true">📋</div>
          <p style={styles.emptyTitle}>Select a document to preview</p>
          <p style={styles.emptySubtitle}>
            Choose a document from the vault on the left to view its contents and AI summary.
          </p>
        </div>
      </div>
    );
  }

  // versions.min(1) is enforced by the Zod schema, so versions[0] is always defined
  const latest = document.versions.reduce(
    (acc, v) => (v.versionNumber > acc.versionNumber ? v : acc),
    document.versions[0]!,
  );

  const uploaderName = resolvePartyName(latest.uploadedByPartyId, parties);
  const categoryLabel = getCategoryLabel(document.category);

  return (
    <div style={styles.previewArea}>
      {/* ── Document preview mock ── */}
      <Card style={styles.docPreviewBox}>
        {/* Preview header */}
        <CardHeader style={styles.previewHeader}>
          <div>
            <Badge variant="outline" style={styles.categoryChip}>{categoryLabel}</Badge>
            <h2 style={styles.docTitle}>{document.title}</h2>
          </div>
          {document.hasRisk && (
            <Badge tone="danger" style={styles.riskBadge} role="status" aria-label="Document has a flagged risk">
              <span aria-hidden="true">⚠</span>
              <span>Possible Issue</span>
            </Badge>
          )}
        </CardHeader>

        <CardContent style={styles.previewContent}>
          {/* Metadata grid */}
          <div style={styles.metaGrid}>
            <MetaItem label="Uploaded" value={formatDate(latest.uploadedAt)} />
            <MetaItem label="By" value={uploaderName} />
            <MetaItem label="Size" value={formatBytes(latest.sizeBytes)} />
            <MetaItem label="Version" value={`v${latest.versionNumber} of ${document.versions.length}`} />
            {latest.isSigned && (
              <MetaItem label="Signed" value={`${latest.signatureProvider ?? 'DocuSign'} · ${latest.signedAt ? formatDate(latest.signedAt) : 'Yes'}`} />
            )}
            <MetaItem label="File" value={latest.filename} />
          </div>

          {/* Preview placeholder — would be replaced with react-pdf iframe in production */}
          <div style={styles.pdfPlaceholder} role="img" aria-label={`Preview of ${document.title}`}>
            <div style={styles.pdfPlaceholderInner}>
              <span style={styles.pdfIcon} aria-hidden="true">📄</span>
              <p style={styles.pdfPlaceholderTitle}>{document.title}</p>
              <p style={styles.pdfPlaceholderSub}>
                {latest.filename}
              </p>
              <p style={styles.pdfPlaceholderNote}>
                PDF preview · {formatBytes(latest.sizeBytes)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── AI Summary box ── */}
      {document.aiSummary !== undefined && (
        <div style={styles.aiSummaryBox}>
          <div style={styles.aiSummaryHeader}>
            <Badge tone="warn" style={styles.aiSummaryTitleBadge}>
              <span aria-hidden="true">⚡</span>
              <span>AI Summary</span>
            </Badge>
            <span style={styles.aiPoweredBadge}>Auto-generated · Not legal advice</span>
          </div>
          <p style={styles.aiSummaryText}>{document.aiSummary}</p>
        </div>
      )}
    </div>
  );
}

// ── MetaItem sub-component ────────────────────────────────────────────────────

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.metaItem}>
      <span style={styles.metaLabel}>{label}</span>
      <span style={styles.metaValue}>{value}</span>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  previewArea: {
    display: 'flex',
    flexDirection: 'column' as const,
    height: '100%',
    overflow: 'hidden',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-md)',
  },
  emptyState: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'var(--spacing-sm)',
    padding: 'var(--spacing-xl)',
    color: 'var(--color-text-dim)',
    textAlign: 'center' as const,
  },
  emptyIcon: {
    // Display-scale emoji glyph; no app-tier font-size token above base (13px).
    /* FEEDBACK: design-system needs a display type scale (--font-size-xl/2xl) */
    fontSize: '40px',
    marginBottom: 'var(--spacing-sm)',
    opacity: 0.4,
  },
  emptyTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-medium)',
    color: 'var(--color-text-muted)',
  },
  emptySubtitle: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-dim)',
    maxWidth: '280px',
    lineHeight: 1.5,
  },
  docPreviewBox: {
    flex: 1,
    gap: 0,
    padding: 0,
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    boxShadow: 'none',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column' as const,
    minHeight: 0,
  },
  previewHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-md)',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  previewContent: {
    flex: 1,
    minHeight: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    overflow: 'hidden',
  },
  categoryChip: {
    color: 'var(--color-accent)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    marginBottom: 'var(--spacing-xs)',
  },
  docTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    lineHeight: 1.3,
    margin: 0,
  },
  riskBadge: {
    whiteSpace: 'nowrap' as const,
    flexShrink: 0,
  },
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: 'var(--spacing-xs) var(--spacing-lg)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  metaItem: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '1px',
  },
  metaLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-bold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  metaValue: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
  },
  pdfPlaceholder: {
    flex: 1,
    background: 'var(--color-surface-2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'auto',
  },
  pdfPlaceholderInner: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    padding: 'var(--spacing-xl)',
    textAlign: 'center' as const,
  },
  pdfIcon: {
    // Display-scale emoji glyph; no app-tier font-size token above base (13px).
    /* FEEDBACK: design-system needs a display type scale (--font-size-xl/2xl) */
    fontSize: '48px',
    opacity: 0.3,
  },
  pdfPlaceholderTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-medium)',
    color: 'var(--color-text-muted)',
    maxWidth: '360px',
  },
  pdfPlaceholderSub: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    fontFamily: 'var(--font-mono)',
    background: 'var(--color-surface-3)',
    padding: '2px var(--spacing-sm)',
    borderRadius: 'var(--radius-xs)',
  },
  pdfPlaceholderNote: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
  },
  aiSummaryBox: {
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    padding: 'var(--spacing-md)',
    flexShrink: 0,
  },
  aiSummaryHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    marginBottom: 'var(--spacing-sm)',
  },
  aiSummaryTitleBadge: {
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
  },
  aiPoweredBadge: {
    fontSize: 'var(--font-size-xs)',
    color: 'var(--color-text-dim)',
    marginLeft: 'auto',
    fontStyle: 'italic' as const,
  },
  aiSummaryText: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
    lineHeight: 1.6,
  },
} as const;
