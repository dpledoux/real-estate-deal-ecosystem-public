/**
 * UnderwritingStage — Underwriting tab root component.
 *
 * Assembles the layout:
 *   - SDAViewer (top — financial model summary card)
 *   - CapitalWaterfall (below SDAViewer — capital structure)
 *   - VersionHistory (modal, triggered from SDAViewer version badge)
 *
 * Owns selectedSdaVersion state. Calls projectDealForUnderwriting() with
 * the current viewer to produce the role-filtered projection; sub-components
 * receive only what they are allowed to see.
 *
 * DS conformance (REA-48): the no-access / no-data surfaces are DS `Card`s, the
 * "viewing as" persona chip is a DS `Badge` (persona tone), and the footer
 * navigation controls are DS `Button`s. The root carries `data-ds-root` +
 * `data-theme` so the DS persona/semantic `--ds-*` vars resolve even when this
 * stage is rendered in isolation (R1) — its only role-projection branches
 * (deriveVisibleTabs / showWaterfall / lpEquityAggregate / hasAccess) are
 * preserved unchanged; this is a purely presentational refactor.
 */
import { useState, useMemo } from 'react';
import { Badge, Button, Card, CardContent } from '@rede/design-system';
import { type SDAVersion } from '@/schemas/SDAModel';
import { usePersona } from '@/context/PersonaContext';
import { useTheme } from '@/context/ThemeContext';
import { projectDealForUnderwriting } from '@/lib/projectDealForUnderwriting';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { SDAViewer, type SDAViewerProps } from './SDAViewer';
import { VersionHistory } from './VersionHistory';
import { CapitalWaterfall } from './CapitalWaterfall';

// ── Derive visible tabs from projection ───────────────────────────────────────
// We do NOT branch on viewer.role here. Instead we infer tab visibility from
// what the projection provides — the projection is the enforcement surface.

type TabId = SDAViewerProps['visibleTabs'][number];

function deriveVisibleTabs(
  showVersionHistory: boolean,
  hasFullSdaData: boolean,
): TabId[] {
  if (hasFullSdaData) {
    // Sponsor: all three tabs
    return ['inputs', 'outputs', 'assumptions'];
  }
  if (showVersionHistory) {
    // Should not happen in current rules, but guard
    return ['outputs'];
  }
  // Lender / Broker: outputs only
  return ['outputs'];
}

// ── Persona presentation ──────────────────────────────────────────────────────

function resolvePersonaLabel(role: string): string {
  const labels: Record<string, string> = {
    sponsor: 'Sponsor / GP',
    lp: 'LP Investor',
    broker: 'Broker',
    lender: 'Lender',
    attorney: 'Attorney',
    title: 'Title',
  };
  return labels[role] ?? role;
}

// ── Main component ────────────────────────────────────────────────────────────

export function UnderwritingStage() {
  const { viewer } = usePersona();
  const { resolved } = useTheme();

  // Role-filtered projection — recomputed whenever viewer changes
  const projection = useMemo(
    () => projectDealForUnderwriting(bridgewaterFlats, viewer),
    [viewer],
  );

  // Selected SDA version (null = show active/latest version)
  const [selectedSdaVersion, setSelectedSdaVersion] = useState<SDAVersion | null>(null);

  // Version history modal state
  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false);

  // Reset selected version when viewer changes
  // (viewer change forces projection recalc; stale selectedSdaVersion wouldn't
  //  exist in the new projection's versions array anyway)
  const sdaModel = projection.sdaModel;

  const visibleTabs = useMemo((): TabId[] => {
    if (sdaModel === undefined) return ['outputs'];
    // Sponsor has showVersionHistory=true AND multiple versions
    const hasFullData = sdaModel.showVersionHistory && sdaModel.versions.length > 1;
    return deriveVisibleTabs(sdaModel.showVersionHistory, hasFullData);
  }, [sdaModel]);

  // ── No-access state ────────────────────────────────────────────────────────
  if (!projection.hasAccess) {
    return (
      <div data-ds-root data-theme={resolved} style={styles.noAccessRoot}>
        <Card style={styles.noAccessCard}>
          <CardContent style={styles.noAccessCardContent}>
            <p style={styles.noAccessIcon}>&#128274;</p>
            <h2 style={styles.noAccessTitle}>Underwriting Not Available</h2>
            <p style={styles.noAccessMessage}>
              {projection.noAccessReason ?? 'You do not have access to underwriting data.'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (sdaModel === undefined) {
    return (
      <div data-ds-root data-theme={resolved} style={styles.noAccessRoot}>
        <Card style={styles.noAccessCard}>
          <CardContent style={styles.noAccessCardContent}>
            <p style={styles.noAccessIcon}>&#8212;</p>
            <h2 style={styles.noAccessTitle}>No SDA Data</h2>
            <p style={styles.noAccessMessage}>
              No Syndicated Deal Analyzer data is available for your role.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Validate selectedSdaVersion is still in the current projection's versions
  const safeSelectedVersion: SDAVersion | null = selectedSdaVersion !== null &&
    sdaModel.versions.some((v) => v.versionNumber === selectedSdaVersion.versionNumber)
    ? selectedSdaVersion
    : null;

  return (
    <div data-ds-root data-theme={resolved} style={styles.stageRoot}>
      {/* ── Stage header ── */}
      <div style={styles.stageHeader}>
        <div>
          <h2 style={styles.stageName}>Underwriting</h2>
          <p style={styles.stageSubtitle}>
            Financial model, version history, capital structure
          </p>
        </div>
        <div style={styles.personaLabel}>
          <span style={styles.personaLabelText}>Viewing as:</span>
          <Badge tone={viewer.role}>
            {resolvePersonaLabel(viewer.role)}
          </Badge>
        </div>
      </div>

      {/* ── Content area ── */}
      <div style={styles.content}>
        {/* SDA Viewer */}
        <SDAViewer
          sdaModel={sdaModel}
          selectedVersion={safeSelectedVersion}
          onVersionBadgeClick={() => setIsVersionHistoryOpen(true)}
          visibleTabs={visibleTabs}
        />

        {/* Capital Waterfall — visible for sponsor (full) and lender (simplified).
            Broker, LP, attorney, and title do not see capital structure details. */}
        {projection.showWaterfall ? (
          <div style={styles.waterfallSection}>
            <CapitalWaterfall projection={projection} />
          </div>
        ) : (
          <Card style={styles.waterfallUnavailable}>
            <CardContent style={styles.waterfallUnavailableContent}>
              <span style={styles.waterfallUnavailableText}>
                Capital structure details are not available for{' '}
                {resolvePersonaLabel(viewer.role)} role.
              </span>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Footer ── */}
      <div style={styles.footer}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            window.history.pushState(null, '', window.location.pathname.replace('/underwriting', '/dd'));
            window.dispatchEvent(new PopStateEvent('popstate'));
          }}
        >
          &#8592; Due Diligence
        </Button>

        <div style={styles.footerCenter} />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            window.history.pushState(null, '', window.location.pathname.replace('/underwriting', '/closing'));
            window.dispatchEvent(new PopStateEvent('popstate'));
          }}
        >
          Closing &#8594;
        </Button>
      </div>

      {/* ── VersionHistory Modal ── */}
      {isVersionHistoryOpen && sdaModel.showVersionHistory && (
        <VersionHistory
          versions={sdaModel.versions}
          activeVersionNumber={
            safeSelectedVersion?.versionNumber ?? sdaModel.activeVersionNumber
          }
          parties={projection.parties}
          onSelectVersion={(version) => {
            setSelectedSdaVersion(version);
            setIsVersionHistoryOpen(false);
          }}
          onClose={() => setIsVersionHistoryOpen(false)}
        />
      )}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
// Inline styles reference DS tokens only. No-access / no-data / waterfall-
// unavailable surfaces are DS `Card`s; the persona chip is a DS `Badge`; footer
// navigation controls are DS `Button`s.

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
  content: {
    flex: 1,
    overflowY: 'auto' as const,
    padding: 'var(--spacing-lg)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-lg)',
  },
  waterfallSection: {
    // no extra styles needed — CapitalWaterfall is self-contained
  },
  waterfallUnavailable: {
    padding: 0,
  },
  waterfallUnavailableContent: {
    padding: 'var(--spacing-md) var(--spacing-lg)',
  },
  waterfallUnavailableText: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-dim)',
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
  },
  noAccessRoot: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: 'var(--spacing-xl)',
    background: 'var(--color-bg)',
  },
  noAccessCard: {
    maxWidth: '420px',
    width: '100%',
  },
  noAccessCardContent: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 'var(--spacing-md)',
    textAlign: 'center' as const,
  },
  noAccessIcon: {
    // Display-scale emoji glyph; no app-tier font-size token above base (13px).
    // FEEDBACK: design-system needs a display type scale (--font-size-lg/xl/2xl).
    fontSize: '40px',
    margin: 0,
  },
  noAccessTitle: {
    // Display-scale heading; no app-tier font-size token above base (13px).
    // FEEDBACK: design-system needs a display type scale (--font-size-lg/xl/2xl).
    fontSize: '18px',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: 0,
  },
  noAccessMessage: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
    lineHeight: 1.5,
    margin: 0,
  },
} as const;
