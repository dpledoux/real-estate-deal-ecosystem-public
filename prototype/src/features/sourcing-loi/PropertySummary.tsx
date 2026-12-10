/**
 * PropertySummary — Property overview card for the Sourcing + LOI stage.
 *
 * 4-column grid: Property Name | Units | Year Built | Price
 * Also shows address, asset class, and market context.
 *
 * Per design notes: simpler than PropertyOverview (no rent roll, no photos).
 * Used specifically in the combined SourcingLOI tab.
 *
 * ── DS conformance (REA-68) ──────────────────────────────────────────────────
 * Chrome is built on `@rede/design-system` primitives (Card / CardHeader /
 * CardContent / Badge). The card title stays a native <h3 data-slot="card-title">
 * (NOT the DS CardTitle, which renders a <div> and drops the heading role —
 * REA-50 lesson in CLAUDE.md). Inner stat/market blocks remain bespoke but are
 * fully token-driven (every color / size / weight / spacing is a `var(--*)`).
 */
import { Badge, Card, CardContent, CardHeader } from '@rede/design-system';
import { type Property } from '@/schemas/Property';

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

// ── Property type labels ──────────────────────────────────────────────────────

const PROPERTY_TYPE_LABELS: Record<Property['propertyType'], string> = {
  multifamily: 'Multifamily',
  office: 'Office',
  retail: 'Retail',
  industrial: 'Industrial',
  'mixed-use': 'Mixed-Use',
};

// ── Stat cell ─────────────────────────────────────────────────────────────────

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.statCell}>
      <span style={styles.statLabel}>{label}</span>
      <span style={styles.statValue}>{value}</span>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface PropertySummaryProps {
  property: Property;
  acquisitionPrice: number;
}

export function PropertySummary({ property, acquisitionPrice }: PropertySummaryProps) {
  const fullAddress = `${property.addressLine1}${property.addressLine2 ? `, ${property.addressLine2}` : ''}, ${property.city}, ${property.state} ${property.postalCode}`;
  const assetClass = PROPERTY_TYPE_LABELS[property.propertyType];

  return (
    <Card className="gap-0 overflow-hidden py-0">
      {/* ── Header ── */}
      <CardHeader style={styles.header}>
        <div>
          <h3 data-slot="card-title" style={styles.propertyName}>
            {property.name}
          </h3>
          <p style={styles.address}>{fullAddress}</p>
          {property.submarket && (
            <p style={styles.submarket}>Submarket: {property.submarket}</p>
          )}
        </div>
        <Badge variant="outline">{assetClass}</Badge>
      </CardHeader>

      <CardContent style={styles.body}>
        {/* ── 4-column stat grid ── */}
        <div style={styles.statGrid} role="group" aria-label="Property summary">
          <StatCell label="Property Name" value={property.name} />
          <StatCell label="Units" value={String(property.units)} />
          <StatCell label="Year Built" value={String(property.yearBuilt)} />
          <StatCell label="Acquisition Price" value={fmtCurrency(acquisitionPrice)} />
        </div>

        {/* ── Secondary stats ── */}
        <div style={styles.secondaryGrid}>
          <StatCell label="Asset Class" value={assetClass} />
          <StatCell label="Occupancy" value={`${(property.occupancyPct * 100).toFixed(0)}%`} />
          {property.askingPrice !== undefined && (
            <StatCell label="Asking Price" value={fmtCurrency(property.askingPrice)} />
          )}
          {property.currentNoi !== undefined && (
            <StatCell label="T-12 NOI" value={fmtCurrency(property.currentNoi)} />
          )}
          <StatCell label="Avg In-Place Rent" value={`${fmtCurrency(property.currentAvgRent)}/mo`} />
          <StatCell label="Market Avg Rent" value={`${fmtCurrency(property.marketAvgRent)}/mo`} />
        </div>

        {/* ── Market / location note ── */}
        {property.market && (
          <div style={styles.marketNote}>
            <span style={styles.marketLabel}>Market:</span>
            <span style={styles.marketValue}>{property.market}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  header: {
    display: 'flex',
    flexDirection: 'row' as const,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-md)',
    borderBottom: '1px solid var(--color-border)',
  },
  propertyName: {
    fontSize: 'var(--font-size-lg)' /* nearest token; 18px→16px intentional snap */,
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: '0 0 var(--spacing-xs)',
    lineHeight: 1.2,
  },
  address: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
    margin: '0 0 var(--spacing-2xs)',
    lineHeight: 1.4,
  },
  submarket: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    margin: 0,
  },
  body: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-md)',
    padding: 'var(--spacing-md)',
  },
  statGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 'var(--spacing-sm)',
  },
  secondaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
    gap: 'var(--spacing-sm)',
  },
  statCell: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-xs)',
    padding: 'var(--spacing-sm) var(--spacing-md)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
  },
  statLabel: {
    fontSize: 'var(--font-size-xs)',
    fontWeight: 'var(--font-weight-semibold)',
    letterSpacing: 'var(--letter-spacing-caps)',
    textTransform: 'uppercase' as const,
    color: 'var(--color-text-dim)',
  },
  statValue: {
    fontSize: 'var(--font-size-md)' /* nearest token; 15px→16px intentional snap */,
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
  },
  marketNote: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-xs)',
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    padding: 'var(--spacing-xs) var(--spacing-sm)',
    background: 'var(--color-surface-2)',
    border: '1px solid var(--color-border-soft)',
    borderRadius: 'var(--radius-xs)',
  },
  marketLabel: {
    fontWeight: 'var(--font-weight-semibold)',
    textTransform: 'uppercase' as const,
    letterSpacing: 'var(--letter-spacing-label)',
    fontSize: 'var(--font-size-xs)',
  },
  marketValue: {
    color: 'var(--color-text-muted)',
  },
} as const;
