/**
 * Unit tests for projectDealForUnderwriting.
 *
 * Verifies that the underwriting projection correctly filters SDA model
 * versions, capital commitment data, and party lists for each of the six
 * viewer roles, using the canonical Bridgewater Flats fixture.
 *
 * Role-gating rules (from P10.2):
 *   - Sponsor: all non-lender SDA versions, full capital commitments, waterfall visible
 *   - Lender: latest version only, no individual LP lines, waterfall visible (aggregate)
 *   - Broker: latest version only (simplified outputs), no waterfall
 *   - LP: hasAccess=false
 *   - Attorney: hasAccess=false
 *   - Title: hasAccess=false
 */
import { describe, it, expect } from 'vitest';
import { projectDealForUnderwriting } from './projectDealForUnderwriting';
import { bridgewaterFlats, PARTY_IDS } from '@/mocks/fixtures/bridgewater-flats';
import type { Viewer } from '@/schemas/Role';

// ── Viewer fixtures ───────────────────────────────────────────────────────────

const sponsorViewer: Viewer = {
  role: 'sponsor',
  partyId: PARTY_IDS.sponsorDelgado,
};

const lpViewer: Viewer = {
  role: 'lp',
  partyId: PARTY_IDS.lpSunrise,
};

const brokerViewer: Viewer = {
  role: 'broker',
  partyId: PARTY_IDS.brokerCastellano,
};

const lenderViewer: Viewer = {
  role: 'lender',
  partyId: PARTY_IDS.lenderOkafor,
};

const attorneyViewer: Viewer = {
  role: 'attorney',
  partyId: PARTY_IDS.attorneyNkemdirim,
};

const titleViewer: Viewer = {
  role: 'title',
  partyId: PARTY_IDS.titleWeston,
};

// ── SDA model version access ──────────────────────────────────────────────────
//
// Bridgewater Flats fixture has 3 SDA versions:
//   v1 — sponsor, createdAt 2025-09-16 (isLenderUnderwriting=false)
//   v4 — sponsor, createdAt 2025-11-19T16:45:00Z (isLenderUnderwriting=false)
//   v5 — lender,  createdAt 2025-11-19T17:00:00Z (isLenderUnderwriting=true)
//
// Expected per role:
//   Sponsor  = 2 versions (v1, v4 — non-lender versions only)
//   Lender   = 1 version  (latest overall = v5, lender UW)
//   Broker   = 1 version  (latest overall = v5)
//   LP       = no SDA access (hasAccess=false)
//   Attorney = no SDA access (hasAccess=false)
//   Title    = no SDA access (hasAccess=false)

describe('projectDealForUnderwriting — SDA version access', () => {
  it('Sponsor sees 2 non-lender versions (v1 and v4)', () => {
    const projection = projectDealForUnderwriting(bridgewaterFlats, sponsorViewer);
    expect(projection.hasAccess).toBe(true);
    expect(projection.sdaModel).toBeDefined();
    const versions = projection.sdaModel!.versions;
    expect(versions).toHaveLength(2);
    expect(versions.every((v) => !v.isLenderUnderwriting)).toBe(true);
    const versionNumbers = versions.map((v) => v.versionNumber).sort();
    expect(versionNumbers).toEqual([1, 4]);
  });

  it('Sponsor can see version history (showVersionHistory=true)', () => {
    const { sdaModel } = projectDealForUnderwriting(bridgewaterFlats, sponsorViewer);
    expect(sdaModel!.showVersionHistory).toBe(true);
  });

  it('Lender sees 1 version (the latest version overall)', () => {
    const projection = projectDealForUnderwriting(bridgewaterFlats, lenderViewer);
    expect(projection.hasAccess).toBe(true);
    expect(projection.sdaModel).toBeDefined();
    expect(projection.sdaModel!.versions).toHaveLength(1);
  });

  it('Lender cannot see version history (showVersionHistory=false)', () => {
    const { sdaModel } = projectDealForUnderwriting(bridgewaterFlats, lenderViewer);
    expect(sdaModel!.showVersionHistory).toBe(false);
  });

  it('Broker sees 1 version (latest) with no version history', () => {
    const projection = projectDealForUnderwriting(bridgewaterFlats, brokerViewer);
    expect(projection.hasAccess).toBe(true);
    expect(projection.sdaModel).toBeDefined();
    expect(projection.sdaModel!.versions).toHaveLength(1);
    expect(projection.sdaModel!.showVersionHistory).toBe(false);
  });

  it('LP has no access to underwriting', () => {
    const projection = projectDealForUnderwriting(bridgewaterFlats, lpViewer);
    expect(projection.hasAccess).toBe(false);
    expect(projection.sdaModel).toBeUndefined();
    expect(projection.noAccessReason).toBeDefined();
  });

  it('Attorney has no access to underwriting', () => {
    const projection = projectDealForUnderwriting(bridgewaterFlats, attorneyViewer);
    expect(projection.hasAccess).toBe(false);
    expect(projection.sdaModel).toBeUndefined();
  });

  it('Title has no access to underwriting', () => {
    const projection = projectDealForUnderwriting(bridgewaterFlats, titleViewer);
    expect(projection.hasAccess).toBe(false);
    expect(projection.sdaModel).toBeUndefined();
  });
});

// ── Capital waterfall visibility ──────────────────────────────────────────────

describe('projectDealForUnderwriting — waterfall visibility', () => {
  it('Sponsor sees the waterfall', () => {
    const { showWaterfall } = projectDealForUnderwriting(bridgewaterFlats, sponsorViewer);
    expect(showWaterfall).toBe(true);
  });

  it('Lender sees the waterfall', () => {
    const { showWaterfall } = projectDealForUnderwriting(bridgewaterFlats, lenderViewer);
    expect(showWaterfall).toBe(true);
  });

  it('Broker does not see the waterfall', () => {
    const { showWaterfall } = projectDealForUnderwriting(bridgewaterFlats, brokerViewer);
    expect(showWaterfall).toBe(false);
  });

  it('LP does not see the waterfall', () => {
    const { showWaterfall } = projectDealForUnderwriting(bridgewaterFlats, lpViewer);
    expect(showWaterfall).toBe(false);
  });
});

// ── Capital commitment visibility ─────────────────────────────────────────────
//
// Bridgewater Flats has 5 LP commitments.
//   Sponsor = all 5 commitments
//   Lender  = 0 individual commitments (sees lpEquityAggregate only)
//   Broker  = 0 commitments
//   LP      = own commitment only (filtered by partyId)
//   Attorney/Title = 0 commitments

describe('projectDealForUnderwriting — capital commitment access', () => {
  it('Sponsor sees all 5 commitments', () => {
    const { capitalCommitments } = projectDealForUnderwriting(bridgewaterFlats, sponsorViewer);
    expect(capitalCommitments).toHaveLength(5);
  });

  it('Lender sees no individual LP commitments but has lpEquityAggregate', () => {
    const projection = projectDealForUnderwriting(bridgewaterFlats, lenderViewer);
    expect(projection.capitalCommitments).toHaveLength(0);
    expect(projection.lpEquityAggregate).toBeDefined();
    // Aggregate should equal the sum of all commitments: 800K+750K+500K+300K+150K = $2.5M
    expect(projection.lpEquityAggregate).toBe(2_500_000);
  });

  it('Broker sees no commitments', () => {
    const { capitalCommitments } = projectDealForUnderwriting(bridgewaterFlats, brokerViewer);
    expect(capitalCommitments).toHaveLength(0);
  });

  it('LP sees only their own commitment', () => {
    const { capitalCommitments } = projectDealForUnderwriting(bridgewaterFlats, lpViewer);
    // LP has no access so capitalCommitments from their filtered subset
    expect(capitalCommitments.every((c) => c.lpPartyId === lpViewer.partyId)).toBe(true);
  });
});

// ── Party filtering ───────────────────────────────────────────────────────────

describe('projectDealForUnderwriting — party visibility', () => {
  it('Sponsor sees all parties including LPs', () => {
    const { parties } = projectDealForUnderwriting(bridgewaterFlats, sponsorViewer);
    const lpParties = parties.filter((p) => p.role === 'lp');
    expect(lpParties.length).toBeGreaterThan(0);
  });

  it('Lender does not see LP parties', () => {
    const { parties } = projectDealForUnderwriting(bridgewaterFlats, lenderViewer);
    const lpParties = parties.filter((p) => p.role === 'lp');
    expect(lpParties).toHaveLength(0);
  });

  it('Broker does not see LP parties', () => {
    const { parties } = projectDealForUnderwriting(bridgewaterFlats, brokerViewer);
    const lpParties = parties.filter((p) => p.role === 'lp');
    expect(lpParties).toHaveLength(0);
  });
});

// ── Immutability / purity ─────────────────────────────────────────────────────

describe('projectDealForUnderwriting — pure function contract', () => {
  it('does not mutate the input deal', () => {
    const originalVersionCount = bridgewaterFlats.sdaModel.versions.length;
    const originalCommitmentCount = bridgewaterFlats.capitalCommitments.length;

    projectDealForUnderwriting(bridgewaterFlats, brokerViewer);

    expect(bridgewaterFlats.sdaModel.versions).toHaveLength(originalVersionCount);
    expect(bridgewaterFlats.capitalCommitments).toHaveLength(originalCommitmentCount);
  });

  it('returns a different object reference from the input', () => {
    const result = projectDealForUnderwriting(bridgewaterFlats, sponsorViewer);
    expect(result).not.toBe(bridgewaterFlats);
  });
});
