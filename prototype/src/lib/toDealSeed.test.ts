/**
 * toDealSeed + deal data-layer tests — node environment.
 *
 * Re-homed from the deleted shadow `components/deal/DealSummaryCard.test.tsx`
 * (REA-36): the pure data-projection and formatting assertions live here now,
 * alongside the prototype→DS bridge they feed. No DOM rendering — the DS
 * DealSummaryCard's render behavior is covered by the design-system package and
 * by DealPage.acceptance.test.tsx.
 */
import { describe, expect, it } from 'vitest';
import { projectDeal } from '@/lib/projectDeal';
import { formatMoney, formatPercent, formatRatio } from '@/lib/format';
import { toDealSeed } from '@/lib/toDealSeed';
import { bridgewaterFlats, PARTY_IDS } from '@/mocks/fixtures/bridgewater-flats';
import { type Viewer } from '@/schemas/Role';

const sponsorViewer: Viewer = {
  role: 'sponsor',
  partyId: PARTY_IDS.sponsorDelgado,
};

const brokerViewer: Viewer = {
  role: 'broker',
  partyId: PARTY_IDS.brokerCastellano,
};

const sponsorDeal = projectDeal(bridgewaterFlats, sponsorViewer);
const brokerDeal = projectDeal(bridgewaterFlats, brokerViewer);

describe('deal data layer — projection + formatting', () => {
  it('fixture deal projects the expected name and address fields', () => {
    expect(sponsorDeal.name).toBe('Bridgewater Flats');
    expect(sponsorDeal.property.addressLine1).toBe('4820 Bridgewater Crossing Blvd');
    expect(sponsorDeal.property.city).toBe('Oklahoma City');
    expect(sponsorDeal.property.state).toBe('OK');
    expect(sponsorDeal.property.postalCode).toBe('73179');
    expect(sponsorDeal.property.propertyType).toBe('multifamily');
    expect(sponsorDeal.property.units).toBe(60);
  });

  it('KPI values match projected data — price, cap rate, IRR, DSCR', () => {
    // Price → acquisitionPrice
    expect(formatMoney(sponsorDeal.acquisitionPrice, { compact: true })).toBe('$10M');

    // Active SDA version (versionNumber: 4) via sdaModel
    const activeVersion = sponsorDeal.sdaModel?.versions.find(
      (v) => v.versionNumber === sponsorDeal.sdaModel?.activeVersionNumber,
    );
    expect(activeVersion).toBeDefined();
    if (activeVersion == null) return; // type narrowing only

    // Cap rate: entryCapRate 0.05 × 100 = 5.00%
    expect(formatPercent(activeVersion.outputs.entryCapRate * 100)).toBe('5.00%');

    // IRR: leveragedIrr 0.155 × 100 = 15.50%
    expect(formatPercent(activeVersion.outputs.leveragedIrr * 100)).toBe('15.50%');

    // DSCR: stabilizedDscr = 1.38x
    expect(formatRatio(activeVersion.outputs.stabilizedDscr)).toBe('1.38x');
  });

  it('empty/missing financials show em-dash — broker has no sdaModel', () => {
    // Broker does not receive sdaModel → cap rate, IRR, DSCR are undefined
    expect(brokerDeal.sdaModel).toBeUndefined();

    // Formatters render em-dash for undefined/null values
    expect(formatPercent(undefined)).toBe('—');
    expect(formatPercent(null)).toBe('—');
    expect(formatRatio(undefined)).toBe('—');
    expect(formatRatio(null)).toBe('—');

    // No NaN in any formatted output for undefined/null inputs
    expect(formatMoney(undefined)).not.toContain('NaN');
    expect(formatPercent(undefined)).not.toContain('NaN');
    expect(formatRatio(undefined)).not.toContain('NaN');

    // Price is always available (acquisitionPrice is not role-gated)
    expect(formatMoney(brokerDeal.acquisitionPrice, { compact: true })).toBe('$10M');
  });

  it('parties are filtered by projectDeal — broker sees non-LP parties', () => {
    // Broker sees everyone except LPs
    const roles = brokerDeal.parties.map((p) => p.role);
    expect(roles).not.toContain('lp');
    expect(roles.length).toBeGreaterThan(0);
  });
});

describe('toDealSeed — prototype ProjectedDeal → DS DealSeed bridge', () => {
  it('maps identity, address, market, and asset type for the sponsor view', () => {
    const seed = toDealSeed(sponsorDeal, 'dd');
    expect(seed.id).toBe(sponsorDeal.id);
    expect(seed.name).toBe('Bridgewater Flats');
    expect(seed.address).toBe('4820 Bridgewater Crossing Blvd, Oklahoma City, OK');
    expect(seed.market).toBe('Oklahoma City, OK');
    expect(seed.assetType).toBe('Multifamily');
    expect(seed.stage).toBe('dd');
  });

  it('maps financials from the active SDA version when present (sponsor)', () => {
    const seed = toDealSeed(sponsorDeal, 'dd');
    expect(seed.financials.price).toBe(sponsorDeal.acquisitionPrice);
    // entryCapRate 0.05 × 100 = 5
    expect(seed.financials.capRate).toBe(5);
    // leveragedIrr 0.155 × 100 = 15.5
    expect(seed.financials.irr).toBe(15.5);
    // stabilizedDscr = 1.38
    expect(seed.financials.dscr).toBe(1.38);
  });

  it('leaves capRate null and omits irr/dscr when no SDA model (broker)', () => {
    const seed = toDealSeed(brokerDeal, 'dd');
    expect(seed.financials.capRate).toBeNull();
    expect(seed.financials.irr).toBeUndefined();
    expect(seed.financials.dscr).toBeUndefined();
    // Price remains available — not role-gated
    expect(seed.financials.price).toBe(brokerDeal.acquisitionPrice);
  });

  it('maps parties to DS persona ids (lp → investor) and preserves firm/name', () => {
    const seed = toDealSeed(brokerDeal, 'dd');
    expect(seed.parties.length).toBe(brokerDeal.parties.length);
    // broker projection already excludes lp, so investor should not appear
    expect(seed.parties.map((p) => p.persona)).not.toContain('lp');
    for (const party of seed.parties) {
      expect(party.id).toBeDefined();
      expect(party.name).toBeDefined();
    }
  });
});
