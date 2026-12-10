/**
 * PropertyOverview — Sourcing-stage property card.
 *
 * Displays property details filtered by the SourcingProjection:
 *   - Full view (Sponsor/Broker): all financials, cap rate, rent roll,
 *     market context, value-add analysis, photos
 *   - Summary view (others): address, type, units, asking price, current NOI
 *
 * Components never branch on viewer.role — render from projection only.
 */
import {
  Badge, Card, CardContent, EmptyState,
  MediaGrid, type MediaPhoto,
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@rede/design-system';
import { type SourcingPropertyView } from '@/lib/projectDealForSourcing';
import { type Property } from '@/schemas/Property';

// ── Formatters ────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

function fmtPct(n: number, decimals = 1): string {
  return `${(n * 100).toFixed(decimals)}%`;
}

// ── Property type badge ───────────────────────────────────────────────────────

const PROPERTY_TYPE_LABELS: Record<Property['propertyType'], string> = {
  multifamily: 'Multifamily',
  office: 'Office',
  retail: 'Retail',
  industrial: 'Industrial',
  'mixed-use': 'Mixed-Use',
};

// ── Sub-components ────────────────────────────────────────────────────────────

function StatGrid({ stats }: { stats: { label: string; value: string }[] }) {
  return (
    <div style={styles.statGrid}>
      {stats.map((s) => (
        <div key={s.label} style={styles.statItem}>
          <span style={styles.statLabel}>{s.label}</span>
          <span style={styles.statValue}>{s.value}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * SectionCard — DS `Card` + `CardContent` shell with a native heading.
 * `headingLevel` keeps the correct ARIA heading role for each section.
 */
function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent>
        <div style={styles.sectionBody}>
          <h4 style={styles.sectionTitle}>{title}</h4>
          {children}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Rent roll table ───────────────────────────────────────────────────────────

function RentRollTable({ rentRoll }: { rentRoll: NonNullable<SourcingPropertyView['rentRoll']> }) {
  if (rentRoll.length === 0) return null;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {['Unit Type', 'Units', 'Occupied', 'In-Place Rent', 'Market Rent', 'Upside'].map((h) => (
            <TableHead key={h}>{h}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rentRoll.map((row) => {
          const upside = row.marketRent > 0
            ? ((row.marketRent - row.avgRent) / row.avgRent) * 100
            : 0;
          return (
            <TableRow key={row.unitType}>
              <TableCell>{row.unitType}</TableCell>
              <TableCell className="text-center">{row.count}</TableCell>
              <TableCell className="text-center">
                {row.occupiedCount}/{row.count}
              </TableCell>
              <TableCell>{fmtCurrency(row.avgRent)}/mo</TableCell>
              <TableCell>{fmtCurrency(row.marketRent)}/mo</TableCell>
              <TableCell style={{ color: upside > 0 ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
                +{upside.toFixed(1)}%
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface PropertyOverviewProps {
  propertyView: SourcingPropertyView;
  acquisitionPrice: number;
}

export function PropertyOverview({
  propertyView,
  acquisitionPrice,
}: PropertyOverviewProps) {
  const { property, capRate, rentRoll, valueAddDescription, marketContext, photos, isFullView } =
    propertyView;

  const typeLabel = PROPERTY_TYPE_LABELS[property.propertyType];
  const fullAddress = `${property.addressLine1}${property.addressLine2 ? `, ${property.addressLine2}` : ''}, ${property.city}, ${property.state} ${property.postalCode}`;

  // Core stats always visible
  const coreStats = [
    { label: 'Year Built', value: String(property.yearBuilt) },
    { label: 'Units', value: String(property.units) },
    { label: 'Occupancy', value: fmtPct(property.occupancyPct) },
    { label: 'Property Type', value: typeLabel },
  ];

  // Financial stats — full view only
  const financialStats = isFullView
    ? [
        { label: 'Current NOI', value: property.currentNoi !== undefined ? fmtCurrency(property.currentNoi) : '—' },
        { label: 'Avg In-Place Rent', value: `${fmtCurrency(property.currentAvgRent)}/mo` },
        { label: 'Market Avg Rent', value: `${fmtCurrency(property.marketAvgRent)}/mo` },
        { label: 'Entry Cap Rate', value: capRate !== undefined ? fmtPct(capRate) : '—' },
        { label: 'Asking Price', value: property.askingPrice !== undefined ? fmtCurrency(property.askingPrice) : '—' },
        { label: 'Acquisition Price', value: fmtCurrency(acquisitionPrice) },
      ]
    : [
        { label: 'Asking Price', value: property.askingPrice !== undefined ? fmtCurrency(property.askingPrice) : '—' },
        { label: 'Current NOI', value: property.currentNoi !== undefined ? fmtCurrency(property.currentNoi) : '—' },
      ];

  return (
    <div style={styles.root}>
      {/* ── Header ── */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.headerTitleRow}>
            <h3 style={styles.propertyName}>{property.name}</h3>
            <Badge variant="secondary">{typeLabel}</Badge>
          </div>
          <p style={styles.address}>{fullAddress}</p>
          {property.submarket && (
            <p style={styles.submarket}>Submarket: {property.submarket}</p>
          )}
        </div>
      </div>

      {/* ── Core stats ── */}
      <StatGrid stats={coreStats} />

      {/* ── Financial snapshot ── */}
      <SectionCard title={isFullView ? 'Financial Snapshot' : 'Summary'}>
        <StatGrid stats={financialStats} />
      </SectionCard>

      {/* ── Full-view only sections ── */}
      {isFullView && (
        <>
          {/* Photo grid via DS MediaGrid primitive */}
          {photos.length > 0 && (
            <SectionCard title="Property Photos">
              <MediaGrid
                photos={photos.map((url, i): MediaPhoto => ({
                  id: url,
                  src: url,
                  alt: `Property photo ${i + 1}`,
                }))}
                aria-label="Property photos"
              />
            </SectionCard>
          )}

          {/* Rent roll table */}
          {rentRoll.length > 0 && (
            <SectionCard title="Tenant Roster / Unit Mix">
              <RentRollTable rentRoll={rentRoll} />
            </SectionCard>
          )}

          {/* Value-add opportunity */}
          {valueAddDescription && (
            <SectionCard title="Value-Add Opportunity">
              <p style={styles.narrativeText}>{valueAddDescription}</p>
            </SectionCard>
          )}

          {/* Market context */}
          {marketContext && (
            <SectionCard title="Market Context">
              {marketContext.demographicNotes && (
                <p style={styles.narrativeText}>{marketContext.demographicNotes}</p>
              )}
              {marketContext.employmentNote && (
                <p style={styles.narrativeText}>{marketContext.employmentNote}</p>
              )}
              {marketContext.recentComps.length > 0 && (
                <>
                  <h5 style={styles.subSectionTitle}>Recent Comparable Sales</h5>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {['Property', 'Sale Price', 'Cap Rate', 'Sale Date'].map((h) => (
                          <TableHead key={h}>{h}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {marketContext.recentComps.map((comp) => (
                        <TableRow key={comp.name}>
                          <TableCell>{comp.name}</TableCell>
                          <TableCell>{fmtCurrency(comp.salePrice)}</TableCell>
                          <TableCell>{fmtPct(comp.capRate)}</TableCell>
                          <TableCell>{comp.saleDate}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </>
              )}
            </SectionCard>
          )}
        </>
      )}

      {/* ── Summary-view notice ── */}
      {!isFullView && (
        <EmptyState
          icon={<span aria-hidden="true">{'🔒'}</span>}
          title="Limited view"
          description="Detailed financials, rent roll, and value-add analysis are only available to the Sponsor and Broker."
        />
      )}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  root: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-lg)',
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 'var(--spacing-md)',
  },
  headerLeft: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-xs)',
  },
  headerTitleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap' as const,
  },
  propertyName: {
    fontSize: 'var(--font-size-lg)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    margin: 0,
    lineHeight: 1.2,
  },
  address: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
    margin: 0,
    lineHeight: 1.4,
  },
  submarket: {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-dim)',
    margin: 0,
  },
  statGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
    gap: 'var(--spacing-sm)',
  },
  statItem: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 'var(--spacing-2xs)',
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
    fontSize: 'var(--font-size-lg)',
    fontWeight: 'var(--font-weight-bold)',
    color: 'var(--color-text)',
    fontVariantNumeric: 'tabular-nums',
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
  subSectionTitle: {
    fontSize: 'var(--font-size-sm)',
    fontWeight: 'var(--font-weight-semibold)',
    color: 'var(--color-text-muted)',
    margin: 'var(--spacing-sm) 0 var(--spacing-xs)',
  },
  narrativeText: {
    fontSize: 'var(--font-size-base)',
    color: 'var(--color-text-muted)',
    lineHeight: 1.6,
    margin: 0,
  },
} as const;
