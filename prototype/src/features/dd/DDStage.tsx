/**
 * DDStage — Due Diligence stage root component.
 *
 * Assembles the 3-pane layout:
 *   Left  (300px fixed)  — DocumentVault
 *   Center (1fr)         — DocumentPreview
 *   Right  (280px fixed) — BlockingItems
 *
 * Owns selectedDocId local state. Calls projectDealForDd() with the
 * current viewer to produce the role-filtered projection; components
 * receive only what they are allowed to see.
 */
import { useState, useCallback, useMemo } from 'react';
import { Badge, Button } from '@rede/design-system';
import { type TaskStatus } from '@/schemas/Task';
import { usePersona } from '@/context/PersonaContext';
import { useTheme } from '@/context/ThemeContext';
import { projectDealForDd } from '@/lib/projectDealForDd';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { DocumentVault } from './DocumentVault';
import { DocumentPreview } from './DocumentPreview';
import { BlockingItems } from './BlockingItems';

const COMPLETE_STATUSES: ReadonlyArray<TaskStatus> = ['done', 'skipped'];

export function DDStage() {
  const { viewer } = usePersona();
  const { resolved } = useTheme();

  // Role-filtered deal projection — recomputed whenever viewer changes
  const projection = projectDealForDd(bridgewaterFlats, viewer);

  // Selected document state — local to this component
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const handleSelectDoc = useCallback((docId: string) => {
    setSelectedDocId(docId);
  }, []);

  // Derive allComplete directly from the projection — no lifted callback needed
  const allComplete = useMemo(
    () =>
      projection.tasks.length > 0 &&
      projection.tasks.every((t) => COMPLETE_STATUSES.includes(t.status)),
    [projection.tasks],
  );

  // Resolve the selected document object from the filtered list
  const selectedDoc = selectedDocId !== null
    ? (projection.documents.find((d) => d.id === selectedDocId) ?? null)
    : null;

  return (
    <div data-ds-root data-theme={resolved} style={styles.stageRoot}>
      {/* ── Stage header ── */}
      <div style={styles.stageHeader}>
        <div>
          <h2 style={styles.stageName}>Due Diligence</h2>
          <p style={styles.stageSubtitle}>
            Verify property, financials, title, and condition. Confirm go / no-go before closing.
          </p>
        </div>
        <div style={styles.personaLabel}>
          <span style={styles.personaLabelText}>Viewing as:</span>
          <Badge tone={viewer.role}>
            {resolvePersonaLabel(viewer.role)}
          </Badge>
        </div>
      </div>

      {/* ── 3-pane grid ── */}
      <div style={styles.paneGrid}>
        {/* Left — Document Vault */}
        <DocumentVault
          documents={projection.documents}
          selectedDocId={selectedDocId}
          onSelectDoc={handleSelectDoc}
        />

        {/* Center — Document Preview */}
        <DocumentPreview
          document={selectedDoc}
          parties={projection.parties}
        />

        {/* Right — Blocking Items */}
        <BlockingItems
          tasks={projection.tasks}
          parties={projection.parties}
        />
      </div>

      {/* ── Footer actions ── */}
      <div style={styles.footer}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled
          aria-disabled="true"
          title="DD is the first detailed stage — no previous stage to navigate"
        >
          ← Previous Stage
        </Button>

        <div style={styles.footerCenter}>
          {!allComplete && projection.tasks.length > 0 && (
            <span style={styles.footerHint}>
              Complete all blocking items to proceed
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="default"
          size="sm"
          disabled={!allComplete}
          aria-disabled={!allComplete}
          title={allComplete ? 'Proceed to Closing' : 'Complete all blocking items to proceed'}
        >
          Next Stage →
        </Button>
      </div>
    </div>
  );
}

// ── Persona label helper ──────────────────────────────────────────────────────

function resolvePersonaLabel(role: string): string {
  const labels: Record<string, string> = {
    sponsor:  'Sponsor / GP',
    lp:       'LP Investor',
    broker:   'Broker',
    lender:   'Lender',
    attorney: 'Attorney',
    title:    'Title',
  };
  return labels[role] ?? role;
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  stageRoot: {
    display: 'flex',
    flexDirection: 'column' as const,
    height: '100%',
    overflow: 'hidden',
    background: 'var(--color-bg)',
  },
  stageHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-md) var(--spacing-lg)',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
    background: 'var(--color-surface)',
  },
  stageName: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: 0,
    lineHeight: 1.2,
  },
  stageSubtitle: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
    margin: 'var(--spacing-xs) 0 0',
    lineHeight: 1.4,
  },
  personaLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    flexShrink: 0,
  },
  personaLabelText: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
  },
  paneGrid: {
    flex: 1,
    display: 'grid',
    gridTemplateColumns: '300px 1fr 280px',
    overflow: 'hidden',
    minHeight: 0,
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-sm) var(--spacing-lg)',
    borderTop: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    flexShrink: 0,
  },
  footerCenter: {
    flex: 1,
    display: 'flex',
    justifyContent: 'center',
  },
  footerHint: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    fontStyle: 'italic' as const,
  },
} as const;
