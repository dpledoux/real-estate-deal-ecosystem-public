/**
 * DocumentVault — left pane of the DD stage 3-pane layout.
 *
 * Renders all documents visible to the current viewer, grouped into 5
 * display categories. Document list is scrollable; selected doc receives
 * a highlight. Filtering is already applied by projectDealForDd before
 * this component receives its props — it renders exactly what it receives.
 */
import { Badge, Button, Card } from '@rede/design-system';
import { type Document } from '@/schemas/Document';
import { type DocumentCategory } from '@/schemas/Document';

// ── Category display configuration ───────────────────────────────────────────

interface CategoryConfig {
  label: string;
  /** Which DocumentCategory values belong to this display group */
  categories: DocumentCategory[];
}

const CATEGORY_GROUPS: CategoryConfig[] = [
  {
    label: 'LOI & PSA',
    categories: ['loi', 'psa', 'psa-redline', 'amendment'],
  },
  {
    label: 'Title & Survey',
    categories: ['survey', 'title-commitment', 'title-policy', 'lender-term-sheet'],
  },
  {
    label: 'Environmental',
    categories: ['phase-i-environmental', 'phase-ii-environmental'],
  },
  {
    label: 'Financials',
    categories: ['t12', 'rent-roll', 'appraisal', 'offering-memorandum', 'sda-model'],
  },
  {
    label: 'Inspection',
    categories: ['inspection'],
  },
];

// ── Props ─────────────────────────────────────────────────────────────────────

interface DocumentVaultProps {
  documents: Document[];
  selectedDocId: string | null;
  onSelectDoc: (docId: string) => void;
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
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getLatestVersion(doc: Document) {
  // versions.min(1) is enforced by the Zod schema, so versions[0] is always defined
  return doc.versions.reduce(
    (latest, v) => (v.versionNumber > latest.versionNumber ? v : latest),
    doc.versions[0]!,
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function DocumentVault({ documents, selectedDocId, onSelectDoc }: DocumentVaultProps) {
  // Group documents into display categories, preserving the defined order
  const groups = CATEGORY_GROUPS.map((group) => ({
    label: group.label,
    docs: documents.filter((d) => group.categories.includes(d.category)),
  })).filter((g) => g.docs.length > 0);

  if (documents.length === 0) {
    return (
      <Card role="region" aria-label="Documents" style={styles.vault}>
        <div style={styles.header}>
          <span style={styles.headerTitle}>Documents</span>
          <Badge variant="secondary">0</Badge>
        </div>
        <div style={styles.emptyState}>
          <p style={styles.emptyText}>No documents available for your role in this stage.</p>
        </div>
      </Card>
    );
  }

  return (
    <Card role="region" aria-label="Documents" style={styles.vault}>
      {/* Pane header */}
      <div style={styles.header}>
        <span style={styles.headerTitle}>Documents</span>
        <Badge variant="secondary">{documents.length}</Badge>
      </div>

      {/* Scrollable document list */}
      <div style={styles.scrollArea}>
        {groups.map((group) => (
          <div key={group.label} style={styles.categoryGroup}>
            <div style={styles.categoryLabel}>{group.label}</div>
            {group.docs.map((doc) => {
              const latest = getLatestVersion(doc);
              const isSelected = doc.id === selectedDocId;
              return (
                <Button
                  key={doc.id}
                  type="button"
                  variant="ghost"
                  onClick={() => onSelectDoc(doc.id)}
                  style={{
                    ...styles.docRow,
                    ...(isSelected ? styles.docRowSelected : {}),
                  }}
                  aria-pressed={isSelected}
                  aria-label={`Select document: ${doc.title}`}
                >
                  {/* File icon */}
                  <span style={styles.docIcon} aria-hidden="true">
                    {doc.versions[0]?.isSigned ? '✍' : '📄'}
                  </span>

                  <div style={styles.docMeta}>
                    <span
                      style={{
                        ...styles.docTitle,
                        ...(isSelected ? styles.docTitleSelected : {}),
                      }}
                    >
                      {doc.title}
                    </span>
                    <span style={styles.docSubMeta}>
                      {formatDate(latest.uploadedAt)} · {formatBytes(latest.sizeBytes)}
                      {doc.versions.length > 1 && (
                        <Badge variant="secondary" style={styles.versionBadge}>
                          v{latest.versionNumber}
                        </Badge>
                      )}
                    </span>
                  </div>

                  {/* Signed indicator */}
                  {latest.isSigned && (
                    <Badge tone="success" style={styles.signedBadge} title="Signed via DocuSign">
                      ✓
                    </Badge>
                  )}
                </Button>
              );
            })}
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── Styles (inline, design-system tokens) ─────────────────────────────────────

const styles = {
  vault: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 0,
    padding: 0,
    borderRadius: 0,
    boxShadow: 'none',
    background: 'var(--color-surface)',
    borderTop: 'none',
    borderRight: '1px solid var(--color-border)',
    borderBottom: 'none',
    borderLeft: 'none',
    height: '100%',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 'var(--spacing-md) var(--spacing-md) var(--spacing-sm)',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-bold)',
    letterSpacing: 'var(--letter-spacing-label)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  scrollArea: {
    flex: 1,
    overflowY: 'auto' as const,
    padding: 'var(--spacing-sm) 0',
  },
  categoryGroup: {
    marginBottom: 'var(--spacing-sm)',
  },
  categoryLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-bold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
    padding: 'var(--spacing-xs) var(--spacing-md)',
    marginTop: 'var(--spacing-xs)',
  },
  docRow: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    gap: 'var(--spacing-sm)',
    width: '100%',
    height: 'auto',
    paddingTop: 'var(--spacing-sm)',
    paddingRight: 'var(--spacing-md)',
    paddingBottom: 'var(--spacing-sm)',
    paddingLeft: 'var(--spacing-md)',
    background: 'transparent',
    borderTop: 'none',
    borderRight: 'none',
    borderBottom: 'none',
    borderLeft: 'none',
    borderRadius: '0',
    cursor: 'pointer',
    textAlign: 'left' as const,
    transition: 'background var(--duration-fast)',
    color: 'var(--color-text)',
    whiteSpace: 'normal' as const,
  },
  docRowSelected: {
    background: 'var(--color-surface-2)',
    borderLeft: '2px solid var(--color-accent)',
    paddingLeft: 'calc(var(--spacing-md) - 2px)',
  },
  docIcon: {
    // Display-scale file glyph (📄/✍); no app-tier font-size token above base (13px).
    /* FEEDBACK: design-system needs a display type scale (--font-size-lg/xl) */
    fontSize: '14px',
    flexShrink: 0,
    marginTop: '1px',
    lineHeight: 1,
  },
  docMeta: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '2px',
  },
  docTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-normal)',
    color: 'var(--color-text-muted)',
    lineHeight: 1.3,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
  },
  docTitleSelected: {
    color: 'var(--color-text)',
    fontWeight: 'var(--font-weight-medium)',
  },
  docSubMeta: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-xs)',
    flexWrap: 'wrap' as const,
  },
  versionBadge: {
    flexShrink: 0,
  },
  signedBadge: {
    flexShrink: 0,
    marginTop: '2px',
  },
  emptyState: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 'var(--spacing-xl)',
  },
  emptyText: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-dim)',
    textAlign: 'center' as const,
    lineHeight: 1.5,
  },
} as const;
