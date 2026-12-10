/**
 * SDAViewer — Financial model summary card.
 *
 * Displays the current (or selected) SDA version's key inputs, outputs,
 * and assumptions. Tabs are role-gated via the UnderwritingSdaModel already
 * filtered by projectDealForUnderwriting — this component renders what it
 * receives, never branches on viewer.role directly.
 *
 * DS conformance (REA-48): the section surface is a DS `Card`, the tab bar and
 * version trigger are DS `Button`s, and all financial formatting comes from the
 * shared `@/lib/format` helpers. Remaining inline styles reference DS tokens
 * only — no hardcoded color/spacing/size literals.
 */
import { useState } from 'react';
import {
  Badge,
  type BadgeTone,
  Button,
  Card,
  CardContent,
  CardHeader,
} from '@rede/design-system';
import { type SDAVersion } from '@/schemas/SDAModel';
import { type UnderwritingSdaModel } from '@/lib/projectDealForUnderwriting';
import { formatMoney, formatPercent, formatRatio } from '@/lib/format';

// ── Tab definitions ─────────────────────────────────────────────────────────

type TabId = 'inputs' | 'outputs' | 'assumptions';

interface Tab {
  id: TabId;
  label: string;
}

const ALL_TABS: Tab[] = [
  { id: 'inputs', label: 'Inputs' },
  { id: 'outputs', label: 'Outputs' },
  { id: 'assumptions', label: 'Assumptions' },
];

// ── Props ────────────────────────────────────────────────────────────────────

export interface SDAViewerProps {
  /**
   * Filtered SDA model from projectDealForUnderwriting.
   * Undefined means the viewer has no access (handled by parent).
   */
  sdaModel: UnderwritingSdaModel;
  /**
   * The version to display — if null, the active version is shown.
   */
  selectedVersion: SDAVersion | null;
  /**
   * Called when the version badge is clicked — opens VersionHistory modal.
   */
  onVersionBadgeClick: () => void;
  /**
   * Which tabs this viewer is allowed to see (derived from role in parent).
   */
  visibleTabs: TabId[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** SDA inputs store percentages as fractions (0.0475) — render as 4.75%. */
function fractionToPct(value: number): string {
  return formatPercent(value * 100);
}

/**
 * Map a financial metric to a DS Badge tone by threshold.
 * Tones come from `@rede/design-system`, so the health color flips with the
 * active theme — no raw CSS-var color is applied inline.
 */
function healthTone(
  value: number,
  goodThreshold: number,
  warnThreshold: number,
): BadgeTone {
  if (value >= goodThreshold) return 'success';
  if (value >= warnThreshold) return 'warn';
  return 'danger';
}

// ── Sub-components ────────────────────────────────────────────────────────────

function InputsTab({ version }: { version: SDAVersion }) {
  const { inputs } = version;
  const rows: Array<{ label: string; value: string }> = [
    { label: 'Acquisition Price', value: formatMoney(inputs.acquisitionPrice) },
    { label: 'Units', value: String(inputs.units) },
    { label: 'As-Is NOI', value: formatMoney(inputs.asIsNoi) },
    { label: 'Stabilized NOI', value: formatMoney(inputs.stabilizedNoi) },
    { label: 'Vacancy Rate', value: fractionToPct(inputs.vacancyPct) },
    { label: 'Interest Rate', value: fractionToPct(inputs.interestRatePct) },
    { label: 'LTV', value: fractionToPct(inputs.ltvPct) },
    { label: 'Amortization', value: `${inputs.amortYears}yr` },
    { label: 'Term', value: `${inputs.termYears}yr` },
    { label: 'Hold Period', value: `${inputs.holdYears}yr` },
    { label: 'Preferred Return', value: fractionToPct(inputs.preferredReturnPct) },
    { label: 'Promote', value: fractionToPct(inputs.promotePct) },
    { label: 'Exit Cap Rate', value: fractionToPct(inputs.exitCapRate) },
  ];

  return (
    <div style={styles.tabContent}>
      <dl style={styles.definitionList}>
        {rows.map(({ label, value }) => (
          <div key={label} style={styles.dlRow}>
            <dt style={styles.dlTerm}>{label}</dt>
            <dd style={styles.dlValue}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function OutputsTab({ version, highlighted }: { version: SDAVersion; highlighted: boolean }) {
  const { outputs } = version;
  const irr = outputs.leveragedIrr;
  const em = outputs.equityMultiple;
  const dscr = outputs.stabilizedDscr;

  return (
    <div style={styles.tabContent}>
      {/* Highlighted metrics — IRR + EM */}
      <div style={styles.highlightedMetrics}>
        <div style={styles.highlightCard}>
          <span style={styles.highlightLabel}>Leveraged IRR</span>
          {highlighted ? (
            <Badge tone={healthTone(irr, 0.2, 0.15)}>
              <span style={styles.highlightValue}>{fractionToPct(irr)}</span>
            </Badge>
          ) : (
            <span style={styles.highlightValue}>{fractionToPct(irr)}</span>
          )}
        </div>
        <div style={styles.highlightCard}>
          <span style={styles.highlightLabel}>Equity Multiple</span>
          {highlighted ? (
            <Badge tone={healthTone(em, 2.0, 1.5)}>
              <span style={styles.highlightValue}>{formatRatio(em)}</span>
            </Badge>
          ) : (
            <span style={styles.highlightValue}>{formatRatio(em)}</span>
          )}
        </div>
      </div>

      {/* Secondary metrics */}
      <dl style={styles.definitionList}>
        <div style={styles.dlRow}>
          <dt style={styles.dlTerm}>Avg Cash-on-Cash Return</dt>
          <dd style={styles.dlValue}>{fractionToPct(outputs.averageCashOnCash)}</dd>
        </div>
        <div style={styles.dlRow}>
          <dt style={styles.dlTerm}>Stabilized DSCR</dt>
          <dd style={styles.dlValue}>
            <Badge tone={healthTone(dscr, 1.25, 1.1)}>{formatRatio(dscr)}</Badge>
          </dd>
        </div>
        <div style={styles.dlRow}>
          <dt style={styles.dlTerm}>Entry Cap Rate</dt>
          <dd style={styles.dlValue}>{fractionToPct(outputs.entryCapRate)}</dd>
        </div>
        <div style={styles.dlRow}>
          <dt style={styles.dlTerm}>Projected Exit Price</dt>
          <dd style={styles.dlValue}>{formatMoney(outputs.exitPrice)}</dd>
        </div>
      </dl>
    </div>
  );
}

function AssumptionsTab({ version }: { version: SDAVersion }) {
  const assumptionText = version.notes ??
    'No assumptions recorded for this version.';

  return (
    <div style={styles.tabContent}>
      <p style={styles.assumptionsMeta}>
        <strong>Version {version.versionNumber}</strong>{' '}
        &mdash; {version.scenario} scenario
        {version.isLenderUnderwriting ? ' (Lender internal)' : ''}
      </p>
      <p style={styles.assumptionsText}>{assumptionText}</p>

      {/* Detailed numeric assumptions */}
      <dl style={{ ...styles.definitionList, marginTop: 'var(--spacing-md)' }}>
        <div style={styles.dlRow}>
          <dt style={styles.dlTerm}>Hold Period</dt>
          <dd style={styles.dlValue}>{version.inputs.holdYears} years</dd>
        </div>
        <div style={styles.dlRow}>
          <dt style={styles.dlTerm}>Exit Cap Rate</dt>
          <dd style={styles.dlValue}>{fractionToPct(version.inputs.exitCapRate)}</dd>
        </div>
        <div style={styles.dlRow}>
          <dt style={styles.dlTerm}>Vacancy Assumption</dt>
          <dd style={styles.dlValue}>{fractionToPct(version.inputs.vacancyPct)}</dd>
        </div>
        <div style={styles.dlRow}>
          <dt style={styles.dlTerm}>Preferred Return</dt>
          <dd style={styles.dlValue}>{fractionToPct(version.inputs.preferredReturnPct)}</dd>
        </div>
        <div style={styles.dlRow}>
          <dt style={styles.dlTerm}>Promote</dt>
          <dd style={styles.dlValue}>{fractionToPct(version.inputs.promotePct)}</dd>
        </div>
      </dl>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function SDAViewer({
  sdaModel,
  selectedVersion,
  onVersionBadgeClick,
  visibleTabs,
}: SDAViewerProps) {
  const defaultTab: TabId = visibleTabs[0] ?? 'outputs';
  const [activeTab, setActiveTab] = useState<TabId>(defaultTab);

  // Resolve which version to display.
  // sdaModel.versions is guaranteed non-empty by the projection (versions.length > 0
  // is an invariant enforced upstream), so the sort fallback is always defined.
  const activeVersionNumber = sdaModel.activeVersionNumber;
  const version: SDAVersion = selectedVersion ??
    sdaModel.versions.find((v) => v.versionNumber === activeVersionNumber) ??

    [...sdaModel.versions].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )[0]!;

  // Ensure active tab is always a visible one
  const safeActiveTab: TabId = visibleTabs.includes(activeTab) ? activeTab : defaultTab;

  const visibleTabDefs = ALL_TABS.filter((t) => visibleTabs.includes(t.id));

  return (
    <Card style={styles.card}>
      {/* Card header */}
      <CardHeader style={styles.cardHeader}>
        <div>
          <h3 style={styles.cardTitle}>Syndicated Deal Analyzer</h3>
          <p style={styles.cardSubtitle}>
            {version.scenario.charAt(0).toUpperCase() + version.scenario.slice(1)} scenario
            {version.isLenderUnderwriting ? ' · Lender UW' : ''}
          </p>
        </div>

        {/* Version trigger */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          style={styles.versionBadge}
          onClick={onVersionBadgeClick}
          title="View version history"
          aria-label={`SDA version ${version.versionNumber} — click to view history`}
        >
          SDA v{version.versionNumber}
          {sdaModel.showVersionHistory && (
            <span style={styles.versionHistoryHint}>&nbsp;&#9660;</span>
          )}
        </Button>
      </CardHeader>

      {/* Tab bar */}
      {visibleTabDefs.length > 1 && (
        <div style={styles.tabBar} role="tablist" aria-label="SDA sections">
          {visibleTabDefs.map((tab) => (
            <Button
              key={tab.id}
              type="button"
              role="tab"
              variant="tab"
              aria-selected={safeActiveTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      )}

      {/* Tab content */}
      <CardContent style={styles.cardContent} role="tabpanel">
        {visibleTabDefs.length <= 1 ? (
          /* Single tab (Lender/Broker) — no tab chrome, just render outputs */
          <OutputsTab version={version} highlighted={false} />
        ) : (
          <>
            {safeActiveTab === 'inputs' && <InputsTab version={version} />}
            {safeActiveTab === 'outputs' && (
              <OutputsTab version={version} highlighted />
            )}
            {safeActiveTab === 'assumptions' && <AssumptionsTab version={version} />}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
// Inline styles reference DS tokens only. The card surface, tab buttons, and
// version trigger are DS primitives (Card/Button) and own their own box-model.

const styles = {
  card: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: 'var(--spacing-md) var(--spacing-lg)',
    borderBottom: '1px solid var(--color-border)',
    gap: 'var(--spacing-md)',
  },
  cardTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: 0,
    lineHeight: 1.2,
  },
  cardSubtitle: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    margin: 'var(--spacing-xs) 0 0',
  },
  versionHistoryHint: {
    fontSize: 'var(--font-size-xs)',
    opacity: 0.6,
  },
  versionBadge: {
    flexShrink: 0,
  },
  tabBar: {
    display: 'flex',
    borderBottom: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
  },
  cardContent: {
    padding: 0,
  },
  tabContent: {
    padding: 'var(--spacing-lg)',
  },
  definitionList: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 'var(--spacing-xs)',
    margin: 0,
    padding: 0,
    listStyle: 'none',
  },
  dlRow: {
    display: 'contents',
  },
  dlTerm: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    padding: 'var(--spacing-xs) 0',
    borderBottom: '1px solid var(--color-border-soft)',
    margin: 0,
    fontWeight: 'var(--font-weight-normal)',
  },
  dlValue: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text)',
    padding: 'var(--spacing-xs) 0',
    borderBottom: '1px solid var(--color-border-soft)',
    margin: 0,
    fontWeight: 'var(--font-weight-medium)',
    textAlign: 'right' as const,
  },
  highlightedMetrics: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 'var(--spacing-md)',
    marginBottom: 'var(--spacing-lg)',
  },
  highlightCard: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    padding: 'var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    gap: 'var(--spacing-xs)',
  },
  highlightLabel: {
    fontSize: 'var(--font-size-xs)',
    color: 'var(--color-text-muted)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-caps)',
    fontWeight: 'var(--font-weight-semibold)',
  },
  highlightValue: {
    /* DS-GAP: no display-scale token yet; forward sensor in SDAViewer.conformance.test.tsx */
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-bold)',
    lineHeight: 1,
    color: 'var(--color-text)',
  },
  assumptionsMeta: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-muted)',
    marginBottom: 'var(--spacing-sm)',
    marginTop: 0,
  },
  assumptionsText: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text)',
    lineHeight: 1.6,
    margin: 0,
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-xs)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    fontFamily: 'var(--font-sans)',
  },
} as const;
