/**
 * Unit tests for projectDealForCapitalRaise.
 *
 * Verifies that the capital raise projection correctly filters LP commitments,
 * capital calls, offering documents, and access flags for each of the six
 * viewer roles, using the canonical Bridgewater Flats fixture.
 *
 * Role-gating rules (from P10.3):
 *   - Sponsor: full access — all 5 commitments, all 2 capital calls,
 *     all 4 offering docs; canSeeFullLedger=true; canSponsorAct=true
 *   - LP: own commitment only, own capital calls only, current-version
 *     offering docs; canSeeFullLedger=false; canLpAct=true
 *   - Broker / Lender / Attorney / Title: hasAccess=false
 */
import { describe, it, expect } from 'vitest';
import { projectDealForCapitalRaise } from './projectDealForCapitalRaise';
import { bridgewaterFlats, PARTY_IDS } from '@/mocks/fixtures/bridgewater-flats';
import type { Viewer } from '@/schemas/Role';

// ── Viewer fixtures ───────────────────────────────────────────────────────────

const sponsorViewer: Viewer = {
  role: 'sponsor',
  partyId: PARTY_IDS.sponsorDelgado,
};

const lpSunriseViewer: Viewer = {
  role: 'lp',
  partyId: PARTY_IDS.lpSunrise,
};

const lpRidgemontViewer: Viewer = {
  role: 'lp',
  partyId: PARTY_IDS.lpRidgemont,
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

// ── Access control ────────────────────────────────────────────────────────────

describe('projectDealForCapitalRaise — access control', () => {
  it('Sponsor has access', () => {
    const { hasAccess } = projectDealForCapitalRaise(bridgewaterFlats, sponsorViewer);
    expect(hasAccess).toBe(true);
  });

  it('LP has access', () => {
    const { hasAccess } = projectDealForCapitalRaise(bridgewaterFlats, lpSunriseViewer);
    expect(hasAccess).toBe(true);
  });

  it('Broker does not have access', () => {
    const { hasAccess } = projectDealForCapitalRaise(bridgewaterFlats, brokerViewer);
    expect(hasAccess).toBe(false);
  });

  it('Lender does not have access', () => {
    const { hasAccess } = projectDealForCapitalRaise(bridgewaterFlats, lenderViewer);
    expect(hasAccess).toBe(false);
  });

  it('Attorney does not have access', () => {
    const { hasAccess } = projectDealForCapitalRaise(bridgewaterFlats, attorneyViewer);
    expect(hasAccess).toBe(false);
  });

  it('Title does not have access', () => {
    const { hasAccess } = projectDealForCapitalRaise(bridgewaterFlats, titleViewer);
    expect(hasAccess).toBe(false);
  });

  it('No-access roles return a noAccessReason', () => {
    const { noAccessReason } = projectDealForCapitalRaise(bridgewaterFlats, brokerViewer);
    expect(noAccessReason).toBeDefined();
    expect(noAccessReason!.length).toBeGreaterThan(0);
  });
});

// ── LP commitment ledger ──────────────────────────────────────────────────────
//
// Bridgewater Flats has 5 capital commitments:
//   cc1 → lpSunrise   $800K  funded
//   cc2 → lpChen      $750K  soft-circle
//   cc3 → lpHarrington $500K soft-circle
//   cc4 → lpPatel     $300K  subscription-signed
//   cc5 → lpRidgemont $150K  pitched
//
// Total: $2,500,000

describe('projectDealForCapitalRaise — capital commitments', () => {
  it('Sponsor sees all 5 LP commitments', () => {
    const { capitalCommitments } = projectDealForCapitalRaise(bridgewaterFlats, sponsorViewer);
    expect(capitalCommitments).toHaveLength(5);
  });

  it('Sponsor total committed equals $2,500,000', () => {
    const { capitalCommitments } = projectDealForCapitalRaise(bridgewaterFlats, sponsorViewer);
    const total = capitalCommitments.reduce((sum, c) => sum + c.committedAmount, 0);
    expect(total).toBe(2_500_000);
  });

  it('Sponsor canSeeFullLedger=true', () => {
    const { canSeeFullLedger } = projectDealForCapitalRaise(bridgewaterFlats, sponsorViewer);
    expect(canSeeFullLedger).toBe(true);
  });

  it('LP (Sunrise) sees only their own 1 commitment', () => {
    const { capitalCommitments } = projectDealForCapitalRaise(bridgewaterFlats, lpSunriseViewer);
    expect(capitalCommitments).toHaveLength(1);
    expect(capitalCommitments[0]!.lpPartyId).toBe(PARTY_IDS.lpSunrise);
    expect(capitalCommitments[0]!.committedAmount).toBe(800_000);
  });

  it('LP (Ridgemont) sees only their own 1 commitment', () => {
    const { capitalCommitments } = projectDealForCapitalRaise(bridgewaterFlats, lpRidgemontViewer);
    expect(capitalCommitments).toHaveLength(1);
    expect(capitalCommitments[0]!.lpPartyId).toBe(PARTY_IDS.lpRidgemont);
    expect(capitalCommitments[0]!.committedAmount).toBe(150_000);
  });

  it('LP canSeeFullLedger=false', () => {
    const { canSeeFullLedger } = projectDealForCapitalRaise(bridgewaterFlats, lpSunriseViewer);
    expect(canSeeFullLedger).toBe(false);
  });

  it('No-access role sees 0 commitments', () => {
    const { capitalCommitments } = projectDealForCapitalRaise(bridgewaterFlats, brokerViewer);
    expect(capitalCommitments).toHaveLength(0);
  });
});

// ── Capital calls ─────────────────────────────────────────────────────────────
//
// Bridgewater Flats fixture has 2 deal-level capital calls:
//   call1 → issued to [lpSunrise, lpPatel], status=paid
//   call2 → issued to [lpSunrise, lpChen, lpHarrington, lpPatel], status=pending
//
// Sponsor sees both. LP (Sunrise) sees calls where they are in recipientLpIds.
// LP (Ridgemont) is not in either call's recipientLpIds, so sees 0.

describe('projectDealForCapitalRaise — capital calls', () => {
  it('Sponsor sees all 2 capital calls', () => {
    const { dealCapitalCalls } = projectDealForCapitalRaise(bridgewaterFlats, sponsorViewer);
    expect(dealCapitalCalls).toHaveLength(2);
  });

  it('LP (Sunrise) sees 2 calls they are a recipient of', () => {
    const { dealCapitalCalls } = projectDealForCapitalRaise(bridgewaterFlats, lpSunriseViewer);
    expect(dealCapitalCalls).toHaveLength(2);
    // Confirm both calls include lpSunrise in recipientLpIds
    expect(
      dealCapitalCalls.every((c) => c.recipientLpIds.includes(PARTY_IDS.lpSunrise)),
    ).toBe(true);
  });

  it('LP (Ridgemont) sees 0 calls (not in any recipientLpIds)', () => {
    const { dealCapitalCalls } = projectDealForCapitalRaise(bridgewaterFlats, lpRidgemontViewer);
    expect(dealCapitalCalls).toHaveLength(0);
  });

  it('No-access role sees 0 capital calls', () => {
    const { dealCapitalCalls } = projectDealForCapitalRaise(bridgewaterFlats, lenderViewer);
    expect(dealCapitalCalls).toHaveLength(0);
  });
});

// ── Offering documents ────────────────────────────────────────────────────────
//
// Bridgewater Flats has 4 offering documents, all isCurrentVersion=true.
//   - PPM, subscription agreement, capital call instructions, accreditation form
//
// Sponsor sees all 4 (including non-current). LP sees current-version only (4 total here).

describe('projectDealForCapitalRaise — offering documents', () => {
  it('Sponsor sees all 4 offering documents', () => {
    const { offeringDocuments } = projectDealForCapitalRaise(bridgewaterFlats, sponsorViewer);
    expect(offeringDocuments).toHaveLength(4);
  });

  it('LP sees current-version offering documents', () => {
    const { offeringDocuments } = projectDealForCapitalRaise(bridgewaterFlats, lpSunriseViewer);
    // All 4 fixture docs are isCurrentVersion=true, so LP sees 4
    expect(offeringDocuments).toHaveLength(4);
    expect(offeringDocuments.every((d) => d.isCurrentVersion)).toBe(true);
  });

  it('No-access role sees 0 offering documents', () => {
    const { offeringDocuments } = projectDealForCapitalRaise(bridgewaterFlats, lenderViewer);
    expect(offeringDocuments).toHaveLength(0);
  });
});

// ── Action flags ──────────────────────────────────────────────────────────────

describe('projectDealForCapitalRaise — action flags', () => {
  it('Sponsor canSponsorAct=true, canLpAct=false', () => {
    const projection = projectDealForCapitalRaise(bridgewaterFlats, sponsorViewer);
    expect(projection.canSponsorAct).toBe(true);
    expect(projection.canLpAct).toBe(false);
  });

  it('LP canLpAct=true, canSponsorAct=false', () => {
    const projection = projectDealForCapitalRaise(bridgewaterFlats, lpSunriseViewer);
    expect(projection.canLpAct).toBe(true);
    expect(projection.canSponsorAct).toBe(false);
  });

  it('No-access role canSponsorAct=false, canLpAct=false', () => {
    const projection = projectDealForCapitalRaise(bridgewaterFlats, brokerViewer);
    expect(projection.canSponsorAct).toBe(false);
    expect(projection.canLpAct).toBe(false);
  });
});

// ── Target equity raise ───────────────────────────────────────────────────────

describe('projectDealForCapitalRaise — target equity raise', () => {
  it('All accessible roles see the correct target equity raise ($2.5M)', () => {
    const sponsorProj = projectDealForCapitalRaise(bridgewaterFlats, sponsorViewer);
    const lpProj = projectDealForCapitalRaise(bridgewaterFlats, lpSunriseViewer);
    expect(sponsorProj.targetEquityRaise).toBe(2_500_000);
    expect(lpProj.targetEquityRaise).toBe(2_500_000);
  });
});

// ── Immutability / purity ─────────────────────────────────────────────────────

describe('projectDealForCapitalRaise — pure function contract', () => {
  it('does not mutate the input deal', () => {
    const originalCommitmentCount = bridgewaterFlats.capitalCommitments.length;
    const originalCallCount = bridgewaterFlats.dealCapitalCalls.length;
    const originalDocCount = bridgewaterFlats.offeringDocuments.length;

    projectDealForCapitalRaise(bridgewaterFlats, lpSunriseViewer);

    expect(bridgewaterFlats.capitalCommitments).toHaveLength(originalCommitmentCount);
    expect(bridgewaterFlats.dealCapitalCalls).toHaveLength(originalCallCount);
    expect(bridgewaterFlats.offeringDocuments).toHaveLength(originalDocCount);
  });

  it('returns a different object reference from the input', () => {
    const result = projectDealForCapitalRaise(bridgewaterFlats, sponsorViewer);
    expect(result).not.toBe(bridgewaterFlats);
  });
});
