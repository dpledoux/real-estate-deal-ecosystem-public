/**
 * SourcingLOIStage — Combined Sourcing + LOI stage, tabbed view.
 *
 * Route: /deal/:dealId/sourcing-loi
 *
 * Tabs:
 *   - Sourcing: PropertySummary + OMUploadArea
 *   - LOI:      LOICard + LOITimeline + IndicationOfInterest history
 *
 * Uses projectDealForSourceLOI() for all data — never branches on viewer.role.
 */
import { useMemo, useState } from 'react';
import { Card, CardContent, PersonaChip } from '@rede/design-system';
import { usePersona } from '@/context/PersonaContext';
import { projectDealForSourceLOI } from '@/lib/projectDealForSourceLOI';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { PropertySummary } from './PropertySummary';
import { OMUploadArea } from './OMUploadArea';
import { LOICard } from './LOICard';
import { LOITimeline } from './LOITimeline';
import { IndicationOfInterest } from '@/features/loi/IndicationOfInterest';

// ── Tab type ──────────────────────────────────────────────────────────────────

type TabKey = 'sourcing' | 'loi';

// ── Persona label helper ──────────────────────────────────────────────────────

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
      <Card>
        <CardContent>
          <div style={styles.noAccessBody}>
            <p style={styles.noAccessIcon}>&#128274;</p>
            <h2 style={styles.noAccessTitle}>Not Available</h2>
            <p style={styles.noAccessMessage}>
              {reason ?? 'You do not have access to this stage.'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function SourcingLOIStage() {
  const { viewer } = usePersona();
  const [activeTab, setActiveTab] = useState<TabKey>('sourcing');

  const projection = useMemo(
    () => projectDealForSourceLOI(bridgewaterFlats, viewer),
    [viewer],
  );

  const { sourcing, loi } = projection;

  return (
    <div style={styles.stageRoot}>
      {/* ── Stage header ── */}
      <div style={styles.stageHeader}>
        <div>
          <h2 style={styles.stageName}>Sourcing + LOI</h2>
          <p style={styles.stageSubtitle}>
            {bridgewaterFlats.property.name} · Property evaluation and letter of intent
          </p>
        </div>
        <div style={styles.personaLabel}>
          <span style={styles.personaLabelText}>Viewing as:</span>
          <PersonaChip
            persona={viewer.role}
            label={resolvePersonaLabel(viewer.role)}
          />
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div style={styles.tabBar}>
        {(['sourcing', 'loi'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            style={{
              ...styles.tabBtn,
              ...(activeTab === tab ? styles.tabBtnActive : {}),
            }}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'sourcing' ? 'Sourcing' : 'LOI'}
          </button>
        ))}
      </div>

      {/* ── Scrollable content ── */}
      <div style={styles.content}>
        {activeTab === 'sourcing' && (
          <div style={styles.tabPane}>
            <PropertySummary
              property={sourcing.propertyView.property}
              acquisitionPrice={sourcing.acquisitionPrice}
            />

            {sourcing.canAccessOm && sourcing.offeringMemorandum && (
              <div style={{ marginTop: 'var(--spacing-lg)' }}>
                <OMUploadArea
                  label={sourcing.offeringMemorandum.label}
                  downloadUrl={sourcing.offeringMemorandum.downloadUrl}
                />
              </div>
            )}

            {!sourcing.canAccessOm && (
              <div style={styles.accessNotice}>
                <span>&#128274;</span>
                <span>The offering memorandum is only available to the Sponsor and Broker.</span>
              </div>
            )}
          </div>
        )}

        {activeTab === 'loi' && (
          <div style={styles.tabPane}>
            {!loi.hasAccess ? (
              <NoAccess reason={loi.noAccessReason} />
            ) : (
              <>
                {loi.loi ? (
                  <>
                    <LOICard loi={loi.loi} />
                    <div style={{ marginTop: 'var(--spacing-lg)' }}>
                      <LOITimeline loi={loi.loi} />
                    </div>
                  </>
                ) : (
                  <Card>
                    <CardContent>
                      <div style={styles.emptyBody}>
                        <span style={styles.emptyIcon}>&#128196;</span>
                        <p style={styles.emptyText}>
                          No LOI has been submitted yet. Complete the Sourcing stage and submit an IOI first.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {loi.iois.length > 0 && (
                  <div style={{ marginTop: 'var(--spacing-lg)' }}>
                    <Card>
                      <CardContent>
                        <div style={styles.sectionBody}>
                          <h4 style={styles.sectionTitle}>Historical Indications of Interest</h4>
                          <IndicationOfInterest
                            iois={loi.iois}
                            canSeeIoiDetails={loi.canSeeIoiDetails}
                            askingPrice={bridgewaterFlats.property.askingPrice}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </>
            )}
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
  sectionBody: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  sectionTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: '0 0 var(--spacing-sm)',
    paddingBottom: 'var(--spacing-sm)',
    borderBottom: '1px solid var(--color-border-soft)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
  },
  accessNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    padding: 'var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
  },
  emptyBody: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    padding: 'var(--spacing-md)',
    textAlign: 'center' as const,
  },
  emptyIcon: {
    fontSize: '32px',
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
    margin: 0,
    lineHeight: 1.5,
    maxWidth: '400px',
  },
  noAccessRoot: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 'var(--spacing-xl)',
  },
  noAccessBody: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-md)',
    maxWidth: '420px',
    textAlign: 'center' as const,
  },
  noAccessIcon: {
    fontSize: '40px',
    margin: 0,
  },
  noAccessTitle: {
    fontSize: 'var(--font-size-lg)',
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
