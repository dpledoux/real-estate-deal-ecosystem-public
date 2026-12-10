/**
 * CapitalRaiseStage — Capital Raise surface root component.
 *
 * Assembles:
 *   - LP Commitment Ledger tab
 *   - Capital Calls tab
 *   - Offering Documents tab
 *
 * Uses a tabbed layout. Calls projectDealForCapitalRaise() to produce the
 * role-filtered projection; sub-components receive only what they're allowed.
 *
 * Capital Raise is a parallel surface (not a stage) — accessible any time
 * from LOI through asset management.
 */
import { useState, useMemo } from 'react';
import { Card, Button, MoneyFigure, EmptyState } from '@rede/design-system';
import { usePersona } from '@/context/PersonaContext';
import { projectDealForCapitalRaise } from '@/lib/projectDealForCapitalRaise';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { LPCommitmentLedger } from './LPCommitmentLedger';
import { CapitalCallTracker } from './CapitalCallTracker';
import { OfferingDocuments } from './OfferingDocuments';

// ── Tab definition ────────────────────────────────────────────────────────────

type TabId = 'ledger' | 'calls' | 'offering';

interface Tab {
  id: TabId;
  label: string;
}

const TABS: Tab[] = [
  { id: 'ledger',   label: 'LP Commitment Ledger' },
  { id: 'calls',    label: 'Capital Calls' },
  { id: 'offering', label: 'Offering Documents' },
];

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

// ── No-access state ───────────────────────────────────────────────────────────

function NoAccess({ reason }: { reason: string | undefined }) {
  return (
    <div style={styles.noAccessRoot}>
      <Card className="max-w-[420px]">
        <EmptyState
          icon={<span aria-hidden="true">&#128274;</span>}
          title="Capital Raise Not Available"
          description={
            reason ?? 'You do not have access to the Capital Raise surface.'
          }
        />
      </Card>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function CapitalRaiseStage() {
  const { viewer } = usePersona();

  const projection = useMemo(
    () => projectDealForCapitalRaise(bridgewaterFlats, viewer),
    [viewer],
  );

  const [activeTab, setActiveTab] = useState<TabId>('ledger');

  if (!projection.hasAccess) {
    return <NoAccess reason={projection.noAccessReason} />;
  }

  return (
    <div style={styles.stageRoot}>
      {/* ── Stage header ── */}
      <div style={styles.stageHeader}>
        <div>
          <h2 data-slot="card-title" style={styles.stageName}>Capital Raise</h2>
          <p style={styles.stageSubtitle}>
            Manage LP commitments, track capital calls, share offering documents
          </p>
        </div>
        <div style={styles.personaLabel}>
          <span style={styles.personaLabelText}>Viewing as:</span>
          <span style={styles.personaChip}>{resolvePersonaLabel(viewer.role)}</span>
        </div>
      </div>

      {/* ── Summary strip ── */}
      <div style={styles.summaryStrip}>
        <div style={styles.summaryItem}>
          <span style={styles.summaryKey}>Target Equity</span>
          <MoneyFigure value={projection.targetEquityRaise} compact className="text-sm font-semibold" />
        </div>
        <div style={styles.summaryDivider} />
        <div style={styles.summaryItem}>
          <span style={styles.summaryKey}>LPs</span>
          <span style={styles.summaryVal}>
            {projection.capitalCommitments.length}
            {projection.canSeeFullLedger ? '' : ' (your commitment)'}
          </span>
        </div>
        <div style={styles.summaryDivider} />
        <div style={styles.summaryItem}>
          <span style={styles.summaryKey}>Total Committed</span>
          <MoneyFigure
            value={projection.capitalCommitments.reduce((sum, c) => sum + c.committedAmount, 0)}
            compact
            className="text-sm font-semibold"
          />
        </div>
        <div style={styles.summaryDivider} />
        <div style={styles.summaryItem}>
          <span style={styles.summaryKey}>Capital Calls</span>
          <span style={styles.summaryVal}>{projection.dealCapitalCalls.length}</span>
        </div>
      </div>

      {/* ── Tab nav ── */}
      <nav style={styles.tabNav} aria-label="Capital Raise sections" role="tablist">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <Button
              key={tab.id}
              type="button"
              variant="tab"
              role="tab"
              onClick={() => setActiveTab(tab.id)}
              aria-selected={isActive}
              aria-current={isActive ? 'page' : undefined}
            >
              {tab.label}
            </Button>
          );
        })}
      </nav>

      {/* ── Tab content ── */}
      <div style={styles.content}>
        {activeTab === 'ledger' && (
          <LPCommitmentLedger
            commitments={projection.capitalCommitments}
            parties={projection.parties}
            targetEquityRaise={projection.targetEquityRaise}
            canSeeFullLedger={projection.canSeeFullLedger}
          />
        )}

        {activeTab === 'calls' && (
          <CapitalCallTracker
            calls={projection.dealCapitalCalls}
            parties={projection.parties}
            canSponsorAct={projection.canSponsorAct}
            canLpAct={projection.canLpAct}
          />
        )}

        {activeTab === 'offering' && (
          <OfferingDocuments
            documents={projection.offeringDocuments}
            canSponsorAct={projection.canSponsorAct}
            canLpAct={projection.canLpAct}
          />
        )}
      </div>

      {/* ── Footer ── */}
      <div style={styles.footer}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            const path = window.location.pathname.replace('/capital-raise', '/underwriting');
            window.history.pushState(null, '', path);
            window.dispatchEvent(new PopStateEvent('popstate'));
          }}
        >
          &#8592; Underwriting
        </Button>
        <div style={styles.footerCenter} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            const path = window.location.pathname.replace('/capital-raise', '/closing');
            window.history.pushState(null, '', path);
            window.dispatchEvent(new PopStateEvent('popstate'));
          }}
        >
          Closing &#8594;
        </Button>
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
    // No DS token exists above 13px; this page-title size is intentionally
    // left raw (mirrors the AMExitStage heading-size convention) and is
    // excluded from the AC2 token-position scan.
    fontSize: '16px',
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
  personaChip: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-muted)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-xs)',
    padding: 'var(--spacing-xs) var(--spacing-sm)',
  },
  summaryStrip: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-lg)',
    padding: 'var(--spacing-sm) var(--spacing-lg)',
    background: 'var(--color-surface-2)',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
    overflowX: 'auto' as const,
  },
  summaryItem: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-xs)',
    flexShrink: 0,
  },
  summaryKey: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  summaryVal: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
  },
  summaryDivider: {
    width: '1px',
    height: '28px',
    background: 'var(--color-border)',
    flexShrink: 0,
  },
  tabNav: {
    display: 'flex',
    gap: 0,
    background: 'var(--color-surface)',
    borderBottom: '1px solid var(--color-border)',
    padding: '0 var(--spacing-lg)',
    overflowX: 'auto' as const,
    flexShrink: 0,
  },
  content: {
    flex: 1,
    overflowY: 'auto' as const,
    padding: 'var(--spacing-lg)',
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
} as const;
