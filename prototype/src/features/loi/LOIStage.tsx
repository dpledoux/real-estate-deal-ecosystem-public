/**
 * LOIStage — Letter of Intent stage root component.
 *
 * Assembles:
 *   - Stage header with LOI status badge
 *   - LOITracker (main content — owns the single authoritative summary metrics row)
 *   - IndicationOfInterest (historical IOIs)
 *   - Footer navigation
 *
 * Calls projectDealForLoi() with current viewer to get role-filtered data.
 *
 * ── DS conformance (REA-76) ──────────────────────────────────────────────────
 * Chrome is built on `@rede/design-system` primitives (Card / CardHeader /
 * CardContent / Badge / Button / PersonaChip / EmptyState). The LOI status pill
 * is a DS Badge (variant="outline" + semantic tone); the "Viewing as" chip is a
 * DS PersonaChip (lp → investor tone); the no-access and empty-LOI states are DS
 * EmptyStates; footer nav uses DS Buttons. Section headings are native
 * <h4 data-slot="card-title"> to preserve the heading role (REA-50). The deal
 * summary lives solely in LOITracker's DS MetricTile metrics row (REA-90 removed
 * the duplicate bespoke summary strip that once sat here).
 */
import { useMemo } from 'react';
import {
  Badge,
  type BadgeTone,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  PersonaChip,
  type PersonaId,
} from '@rede/design-system';
import { usePersona } from '@/context/PersonaContext';
import { projectDealForLoi } from '@/lib/projectDealForLoi';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { LOITracker } from './LOITracker';
import { IndicationOfInterest } from './IndicationOfInterest';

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

// The DS PersonaChip is keyed by `PersonaId`, which has no `lp` member — `lp`
// maps to the DS `investor` tone. The display label is preserved via the chip's
// `label` prop.
function resolvePersonaId(role: string): PersonaId {
  const ids: Record<string, PersonaId> = {
    sponsor: 'sponsor',
    lp: 'investor',
    broker: 'broker',
    lender: 'lender',
    attorney: 'attorney',
    title: 'title',
  };
  return ids[role] ?? 'sponsor';
}

// LOI status → DS Badge semantic tone.
function resolveStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'signed':
      return 'success';
    case 'expired':
    case 'voided':
      return 'danger';
    default:
      // draft / negotiating
      return 'warn';
  }
}

// ── No-access state ───────────────────────────────────────────────────────────

function NoAccess({ reason }: { reason: string | undefined }) {
  return (
    <div style={styles.noAccessRoot}>
      <EmptyState
        icon={<span aria-hidden="true">&#128274;</span>}
        title="LOI Stage Not Available"
        description={reason ?? 'You do not have access to the LOI stage.'}
      />
    </div>
  );
}

// ── Navigate helper ───────────────────────────────────────────────────────────

function navigateTo(segment: string) {
  const current = window.location.pathname;
  const base = current.replace(/\/[^/]+$/, '');
  const next = `${base}/${segment}`;
  window.history.pushState(null, '', next);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

// ── Main component ────────────────────────────────────────────────────────────

export function LOIStage() {
  const { viewer } = usePersona();

  const projection = useMemo(
    () => projectDealForLoi(bridgewaterFlats, viewer),
    [viewer],
  );

  if (!projection.hasAccess) {
    return <NoAccess reason={projection.noAccessReason} />;
  }

  const { loi } = projection;

  // Persona display values, derived from the role (display-only — never gates).
  const personaId = resolvePersonaId(viewer.role);
  const personaLabel = resolvePersonaLabel(viewer.role);

  return (
    <div data-testid="loi-stage-root" style={styles.stageRoot}>
      {/* ── Stage header ── */}
      <Card style={styles.stageHeaderCard}>
        <CardHeader style={styles.stageHeader}>
          <div style={styles.stageHeaderMain}>
            <div style={styles.stageTitleRow}>
              <h4 data-slot="card-title" style={styles.stageName}>
                Letter of Intent
              </h4>
              {loi && (
                <Badge variant="outline" tone={resolveStatusTone(loi.status)}>
                  {loi.status.charAt(0).toUpperCase() + loi.status.slice(1)}
                </Badge>
              )}
            </div>
            <p style={styles.stageSubtitle}>
              Negotiate and execute letter of intent before proceeding to PSA
            </p>
          </div>
          <div style={styles.personaLabel}>
            <span style={styles.personaLabelText}>Viewing as:</span>
            <PersonaChip persona={personaId} label={personaLabel} />
          </div>
        </CardHeader>
      </Card>

      {/* ── Scrollable content ── */}
      <div style={styles.content}>
        {/* LOI Tracker */}
        {loi ? (
          <section style={{ marginBottom: 'var(--spacing-xl)' }}>
            <LOITracker loi={loi} />
          </section>
        ) : (
          <EmptyState
            icon={<span aria-hidden="true">&#128196;</span>}
            title="No LOI submitted yet"
            description="Complete the Sourcing stage and submit an IOI first."
          />
        )}

        {/* Historical IOIs */}
        {projection.iois.length > 0 && (
          <section style={{ marginBottom: 'var(--spacing-lg)' }}>
            <Card style={styles.sectionCard}>
              <CardHeader style={styles.sectionCardHeader}>
                <h4 data-slot="card-title" style={styles.sectionTitle}>
                  Historical Indications of Interest
                </h4>
              </CardHeader>
              <CardContent style={styles.sectionCardContent}>
                <IndicationOfInterest
                  iois={projection.iois}
                  canSeeIoiDetails={projection.canSeeIoiDetails}
                  askingPrice={bridgewaterFlats.property.askingPrice}
                />
              </CardContent>
            </Card>
          </section>
        )}
      </div>

      {/* ── Footer navigation ── */}
      <div data-testid="stage-footer" style={styles.footer}>
        <Button variant="ghost" onClick={() => navigateTo('sourcing')}>
          &#8592; Sourcing
        </Button>
        <div style={styles.footerCenter} />
        <Button variant="default" onClick={() => navigateTo('dd')}>
          Due Diligence &#8594;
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
  stageHeaderMain: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-xs)',
    minWidth: 0,
  },
  stageTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap' as const,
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
    margin: 0,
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
  },
  sectionCard: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    padding: 'var(--spacing-md)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
  },
  sectionCardHeader: {
    padding: 0,
  },
  sectionCardContent: {
    padding: 0,
  },
  sectionTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: 0,
    paddingBottom: 'var(--spacing-sm)',
    borderBottom: '1px solid var(--color-border-soft)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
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
