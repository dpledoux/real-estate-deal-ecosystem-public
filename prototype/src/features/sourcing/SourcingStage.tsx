/**
 * SourcingStage — Sourcing stage root component.
 *
 * Assembles:
 *   - Stage header with "Sourcing" title
 *   - PropertyOverview (full width)
 *   - Offering Memorandum download section
 *   - Footer with navigation
 *
 * Calls projectDealForSourcing() with current viewer to get role-filtered data.
 * Components receive only what they are allowed to see.
 */
import { useMemo } from 'react';
import { Button, Card, CardContent, PersonaChip } from '@rede/design-system';
import { usePersona } from '@/context/PersonaContext';
import { projectDealForSourcing } from '@/lib/projectDealForSourcing';
import { bridgewaterFlats } from '@/mocks/fixtures/bridgewater-flats';
import { PropertyOverview } from './PropertyOverview';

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

// ── Offering Memorandum section ───────────────────────────────────────────────

function OfferingMemoSection({
  label,
  downloadUrl,
}: {
  label: string;
  downloadUrl: string | undefined;
}) {
  return (
    <div style={styles.omSection}>
      <div style={styles.omLeft}>
        <span style={styles.omIcon} aria-hidden="true">&#128196;</span>
        <div>
          <p style={styles.omTitle}>{label}</p>
          <p style={styles.omSubtitle}>Offering memorandum from listing broker</p>
        </div>
      </div>
      <Button
        variant="default"
        size="sm"
        onClick={() =>
          downloadUrl
            ? window.alert(`Download: ${downloadUrl}\n(not wired in prototype)`)
            : window.alert('OM not available')
        }
      >
        &#8595; Download OM
      </Button>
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

export function SourcingStage() {
  const { viewer } = usePersona();

  const projection = useMemo(
    () => projectDealForSourcing(bridgewaterFlats, viewer),
    [viewer],
  );

  return (
    <div style={styles.stageRoot}>
      {/* ── Stage header ── */}
      <div style={styles.stageHeader}>
        <div>
          <h2 style={styles.stageName}>Sourcing</h2>
          <p style={styles.stageSubtitle}>
            Property: {bridgewaterFlats.property.name} · Evaluate opportunity and decide to offer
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

      {/* ── Scrollable content ── */}
      <div style={styles.content}>
        {/* Property Overview card */}
        <section style={{ marginBottom: 'var(--spacing-lg)' }}>
          <PropertyOverview
            propertyView={projection.propertyView}
            acquisitionPrice={projection.acquisitionPrice}
          />
        </section>

        {/* Offering Memorandum section — only if viewer can access OM */}
        {projection.canAccessOm && projection.offeringMemorandum && (
          <section style={{ marginBottom: 'var(--spacing-lg)' }}>
            <Card>
              <CardContent>
                <div style={styles.sectionBody}>
                  <h4 style={styles.sectionTitle}>Offering Memorandum</h4>
                  <OfferingMemoSection
                    label={projection.offeringMemorandum.label}
                    downloadUrl={projection.offeringMemorandum.downloadUrl}
                  />
                </div>
              </CardContent>
            </Card>
          </section>
        )}
      </div>

      {/* ── Footer navigation ── */}
      <div style={styles.footer}>
        <Button
          variant="outline"
          size="sm"
          disabled
          aria-disabled="true"
          title="Sourcing is the first stage"
        >
          &#8592; Previous Stage
        </Button>
        <div style={styles.footerCenter}>
          <span style={styles.footerHint}>Move to LOI when ready to make an offer</span>
        </div>
        <Button
          variant="default"
          size="sm"
          onClick={() => navigateTo('loi')}
        >
          Letter of Intent &#8594;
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
    fontSize: 'var(--font-size-lg)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: 0,
    lineHeight: 1.2,
  },
  stageSubtitle: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
    margin: 'var(--spacing-2xs) 0 0',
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
  sectionBody: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-sm)',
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
  omSection: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-sm) 0',
    flexWrap: 'wrap' as const,
  },
  omLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-md)',
  },
  omIcon: {
    fontSize: 'var(--font-size-lg)',
  },
  omTitle: {
    fontSize: 'var(--font-size-base)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text)',
    margin: 0,
    lineHeight: 1.3,
  },
  omSubtitle: {
    fontSize: 'var(--font-size-2xs)',
    color: 'var(--color-text-dim)',
    margin: 'var(--spacing-2xs) 0 0',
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
