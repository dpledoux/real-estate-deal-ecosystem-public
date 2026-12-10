/**
 * AMExitStage — Asset Management + Exit stage, tabbed view.
 *
 * Route: /deal/:dealId/asset-management-exit
 *
 * Tabs:
 *   - Asset Mgmt: NOITracker + LenderCovenant
 *   - Exit Strategy: ExitStrategy component
 *   - Distributions: DistributionQueue
 *
 * Uses projectDealForAMExit() for all data — never branches on viewer.role.
 *
 * Persona gating:
 *   Sponsor: full access to all 3 tabs
 *   LP: summary card only (ytdNoi, latestDscr, nextDistribution) + distributions tab
 *   Broker / Lender / Attorney / Title: access blocked
 *
 * ── DS conformance (REA-71) ──────────────────────────────────────────────────
 * Chrome is built on `@rede/design-system` primitives (Card / CardHeader /
 * CardContent / MetricTile / PersonaChip / EmptyState). The "Viewing as" chip is
 * a DS PersonaChip toned by the viewer's persona (lp is a first-class DS tone);
 * the no-access state is a DS EmptyState;
 * the LP summary metrics render through DS MetricTile. The tab bar stays a
 * bespoke role="tab" group (the DS barrel exports no Tabs primitive yet) but is
 * fully tokenized. Section headings are native <h4 data-slot="card-title"> to
 * preserve the heading role (REA-50).
 */
import { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  MetricTile,
  PersonaChip,
} from '@rede/design-system';
import { usePersona } from '@/context/PersonaContext';
import { projectDealForAMExit } from '@/lib/projectDealForAMExit';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { NOITracker } from './NOITracker';
import { LenderCovenant } from './LenderCovenant';
import { ExitStrategy } from './ExitStrategy';
import { DistributionQueue } from './DistributionQueue';

// ── Tab type ──────────────────────────────────────────────────────────────────

type TabKey = 'asset-mgmt' | 'exit-strategy' | 'distributions';

// ── Persona helpers ───────────────────────────────────────────────────────────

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

// ── No-access state ───────────────────────────────────────────────────────────

function NoAccess({ reason }: { reason: string | undefined }) {
  return (
    <div style={styles.noAccessRoot}>
      <EmptyState
        icon={<span aria-hidden="true">&#128274;</span>}
        title="Not Available"
        description={reason ?? 'You do not have access to the Asset Management stage.'}
      />
    </div>
  );
}

// ── LP Summary card ───────────────────────────────────────────────────────────

function LPSummaryCard({
  ytdNoi,
  latestDscr,
  nextDistributionStatus,
}: {
  ytdNoi: number;
  latestDscr: number;
  nextDistributionStatus: string;
}) {
  return (
    <Card style={styles.lpSummaryCard}>
      <CardHeader style={styles.cardHeader}>
        <h4 data-slot="card-title" style={styles.lpSummaryTitle}>
          LP Investor Summary
        </h4>
      </CardHeader>
      <CardContent style={styles.cardContent}>
        <p style={styles.lpSummaryNote}>
          As an LP Investor, you see a summary of key performance metrics.
          Detailed operating data is available to the Sponsor only.
        </p>
        <div style={styles.lpMetricGrid}>
          <div style={styles.lpMetricCell}>
            <MetricTile label="YTD NOI" value={ytdNoi} kind="money" />
          </div>
          <div style={styles.lpMetricCell}>
            <MetricTile label="Latest DSCR" value={latestDscr} kind="ratio" />
          </div>
          <div style={styles.lpMetricCell}>
            <span style={styles.lpMetricLabel}>Next Distribution</span>
            <span style={styles.lpMetricValue}>{nextDistributionStatus}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function AMExitStage() {
  const { viewer } = usePersona();
  const [activeTab, setActiveTab] = useState<TabKey>('asset-mgmt');

  const projection = useMemo(
    () => projectDealForAMExit(bridgewaterFlats, viewer),
    [viewer],
  );

  // Persona display values + LP-view gate, derived once from the role.
  const personaLabel = resolvePersonaLabel(viewer.role);
  // Visibility gate uses projection shape, not viewer.role (REA-69 §5).
  const isLpView = projection.lpSummary !== undefined;

  // Stage header chrome (DS Card + native <h4> + PersonaChip), shared by the
  // no-access and full-access branches.
  const stageHeader = (
    <Card style={styles.stageHeaderCard}>
      <CardHeader style={styles.stageHeader}>
        <div>
          <h4 data-slot="card-title" style={styles.stageName}>
            Asset Management + Exit
          </h4>
          <p style={styles.stageSubtitle}>
            {bridgewaterFlats.property.name} · Operating performance and exit planning
          </p>
        </div>
        <div style={styles.personaLabel}>
          <span style={styles.personaLabelText}>Viewing as:</span>
          <PersonaChip persona={viewer.role} label={personaLabel} />
        </div>
      </CardHeader>
    </Card>
  );

  if (!projection.hasAccess) {
    return (
      <div style={styles.stageRoot}>
        {stageHeader}
        <NoAccess reason={projection.noAccessReason} />
      </div>
    );
  }

  // LP-specific view: show LP summary card + distributions tab only
  const availableTabs: { key: TabKey; label: string }[] = isLpView
    ? [{ key: 'distributions', label: 'Distributions' }]
    : [
        { key: 'asset-mgmt', label: 'Asset Mgmt' },
        { key: 'exit-strategy', label: 'Exit Strategy' },
        { key: 'distributions', label: 'Distributions' },
      ];

  // Default LP to distributions tab
  const effectiveTab: TabKey = isLpView ? 'distributions' : activeTab;

  return (
    <div style={styles.stageRoot}>
      {/* ── Stage header ── */}
      {stageHeader}

      {/* ── Tab bar ── */}
      <div style={styles.tabBar} role="tablist">
        {availableTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={effectiveTab === tab.key}
            style={{
              ...styles.tabBtn,
              ...(effectiveTab === tab.key ? styles.tabBtnActive : {}),
            }}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Scrollable content ── */}
      <div style={styles.content}>
        {/* LP summary always shown at top for LP role */}
        {isLpView && projection.lpSummary && (
          <div style={{ marginBottom: 'var(--spacing-lg)' }}>
            <LPSummaryCard
              ytdNoi={projection.lpSummary.ytdNoi}
              latestDscr={projection.lpSummary.latestDscr}
              nextDistributionStatus={projection.lpSummary.nextDistributionStatus}
            />
          </div>
        )}

        {/* Asset Mgmt tab (sponsor only) */}
        {effectiveTab === 'asset-mgmt' && (
          <div style={styles.tabPane}>
            {projection.noiRecords !== undefined && (
              <NOITracker records={projection.noiRecords} />
            )}
            {projection.covenantReports !== undefined && (
              <div style={{ marginTop: 'var(--spacing-lg)' }}>
                <LenderCovenant reports={projection.covenantReports} />
              </div>
            )}
          </div>
        )}

        {/* Exit Strategy tab (sponsor only) */}
        {effectiveTab === 'exit-strategy' && projection.exitStrategy && (
          <div style={styles.tabPane}>
            <ExitStrategy strategy={projection.exitStrategy} />
          </div>
        )}

        {/* Distributions tab (sponsor + LP) */}
        {effectiveTab === 'distributions' && projection.distributions !== undefined && (
          <div style={styles.tabPane}>
            <DistributionQueue distributions={projection.distributions} />
          </div>
        )}
      </div>
    </div>
  );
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
  stageHeaderCard: {
    background: 'var(--color-surface)',
    border: 'none',
    borderRadius: 0,
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
    padding: 0,
  },
  stageHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-md) var(--spacing-lg)',
  },
  stageName: {
    fontSize: 'var(--font-size-lg)',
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
  tabBar: {
    display: 'flex',
    gap: '0',
    padding: '0 var(--spacing-lg)',
    borderBottom: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    flexShrink: 0,
  },
  tabBtn: {
    padding: 'var(--spacing-sm) var(--spacing-md)',
    border: 'none',
    borderBottom: '2px solid transparent',
    background: 'transparent',
    color: 'var(--color-text-muted)',
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-medium)',
    cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
    transition: 'color var(--duration-fast), border-color var(--duration-fast)',
    marginBottom: '-1px',
  },
  tabBtnActive: {
    color: 'var(--color-accent)',
    borderBottom: '2px solid var(--color-accent)',
    fontWeight: 'var(--font-weight-semibold)',
  },
  content: {
    flex: 1,
    overflowY: 'auto' as const,
    padding: 'var(--spacing-lg)',
  },
  tabPane: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-lg)',
  },
  lpSummaryCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    padding: 'var(--spacing-md)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  cardHeader: {
    padding: 0,
  },
  cardContent: {
    padding: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  lpSummaryTitle: {
    fontSize: 'var(--font-size-md)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: 0,
    paddingBottom: 'var(--spacing-sm)',
    borderBottom: '1px solid var(--color-border-soft)',
  },
  lpSummaryNote: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    lineHeight: 1.5,
    margin: 0,
  },
  lpMetricGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 'var(--spacing-md)',
  },
  lpMetricCell: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-xs)',
    padding: 'var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
  },
  lpMetricLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  lpMetricValue: {
    fontSize: 'var(--font-size-lg)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
  },
  noAccessRoot: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    padding: 'var(--spacing-xl)',
  },
} as const;
