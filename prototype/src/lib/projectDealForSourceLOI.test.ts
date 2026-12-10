/**
 * Unit tests for projectDealForSourceLOI.
 *
 * Verifies combined sourcing + LOI gating for each persona using
 * the canonical Bridgewater Flats fixture.
 *
 * Persona gating rules:
 *   Sponsor  — full sourcing view; full LOI (all terms, negotiation)
 *   Broker   — full sourcing view; LOI with amendment history
 *   Lender   — summary sourcing; LOI with financing contingencies only
 *   Attorney — summary sourcing; LOI with legal contingencies only
 *   Title    — summary sourcing; LOI summary (price/status only)
 *   LP       — summary sourcing; LOI access blocked
 */
import { describe, it, expect } from 'vitest';
import { projectDealForSourceLOI } from './projectDealForSourceLOI';
import { bridgewaterFlats, PARTY_IDS } from '@/mocks/fixtures/bridgewater-flats';
import type { Viewer } from '@/schemas/Role';

// ── Viewer fixtures ───────────────────────────────────────────────────────────

const sponsorViewer: Viewer = {
  role: 'sponsor',
  partyId: PARTY_IDS.sponsorDelgado,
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

const lpViewer: Viewer = {
  role: 'lp',
  partyId: PARTY_IDS.lpSunrise,
};

// ── Sponsor ───────────────────────────────────────────────────────────────────

describe('projectDealForSourceLOI — Sponsor', () => {
  const result = projectDealForSourceLOI(bridgewaterFlats, sponsorViewer);

  it('sourcing: isFullView = true', () => {
    expect(result.sourcing.propertyView.isFullView).toBe(true);
  });

  it('sourcing: canAccessOm = true', () => {
    expect(result.sourcing.canAccessOm).toBe(true);
  });

  it('sourcing: rent roll has 4 entries', () => {
    expect(result.sourcing.propertyView.rentRoll).toHaveLength(4);
  });

  it('sourcing: acquisitionPrice is $10M', () => {
    expect(result.sourcing.acquisitionPrice).toBe(10_000_000);
  });

  it('loi: hasAccess = true', () => {
    expect(result.loi.hasAccess).toBe(true);
  });

  it('loi: signed status', () => {
    expect(result.loi.loi?.status).toBe('signed');
  });

  it('loi: purchase price is $10M', () => {
    expect(result.loi.loi?.purchasePrice).toBe(10_000_000);
  });

  it('loi: negotiation track is visible (3 items)', () => {
    expect(result.loi.loi?.negotiationTrack).toHaveLength(3);
  });

  it('loi: all 5 contingencies visible', () => {
    expect(result.loi.loi?.contingencies).toHaveLength(5);
  });

  it('loi: canSeeIoiDetails = true', () => {
    expect(result.loi.canSeeIoiDetails).toBe(true);
  });

  it('loi: 2 IOIs in history', () => {
    expect(result.loi.iois).toHaveLength(2);
  });
});

// ── Broker ────────────────────────────────────────────────────────────────────

describe('projectDealForSourceLOI — Broker', () => {
  const result = projectDealForSourceLOI(bridgewaterFlats, brokerViewer);

  it('sourcing: isFullView = true (broker sees their own listing)', () => {
    expect(result.sourcing.propertyView.isFullView).toBe(true);
  });

  it('loi: hasAccess = true', () => {
    expect(result.loi.hasAccess).toBe(true);
  });

  it('loi: canSeeIoiDetails = true', () => {
    expect(result.loi.canSeeIoiDetails).toBe(true);
  });

  it('loi: versions (amendment history) visible', () => {
    expect(result.loi.loi?.versions).toBeDefined();
    expect(result.loi.loi?.versions?.length).toBeGreaterThan(0);
  });

  it('loi: signed status matches fixture', () => {
    expect(result.loi.loi?.status).toBe('signed');
  });
});

// ── Lender ────────────────────────────────────────────────────────────────────

describe('projectDealForSourceLOI — Lender', () => {
  const result = projectDealForSourceLOI(bridgewaterFlats, lenderViewer);

  it('sourcing: isFullView = false (summary only)', () => {
    expect(result.sourcing.propertyView.isFullView).toBe(false);
  });

  it('sourcing: canAccessOm = false', () => {
    expect(result.sourcing.canAccessOm).toBe(false);
  });

  it('sourcing: rent roll is empty', () => {
    expect(result.sourcing.propertyView.rentRoll).toHaveLength(0);
  });

  it('loi: hasAccess = true (lender can see financing terms)', () => {
    expect(result.loi.hasAccess).toBe(true);
  });

  it('loi: contingencies filtered to financing terms only', () => {
    const contingencies = result.loi.loi?.contingencies ?? [];
    expect(contingencies.every((c) => c.isFinancingTerm)).toBe(true);
  });

  it('loi: negotiationTrack is undefined (not visible to lender)', () => {
    expect(result.loi.loi?.negotiationTrack).toBeUndefined();
  });

  it('loi: canSeeIoiDetails = false', () => {
    expect(result.loi.canSeeIoiDetails).toBe(false);
  });
});

// ── Attorney ──────────────────────────────────────────────────────────────────

describe('projectDealForSourceLOI — Attorney', () => {
  const result = projectDealForSourceLOI(bridgewaterFlats, attorneyViewer);

  it('sourcing: isFullView = false', () => {
    expect(result.sourcing.propertyView.isFullView).toBe(false);
  });

  it('loi: hasAccess = true', () => {
    expect(result.loi.hasAccess).toBe(true);
  });

  it('loi: contingencies filtered to legal terms only', () => {
    const contingencies = result.loi.loi?.contingencies ?? [];
    expect(contingencies.every((c) => c.isLegalTerm)).toBe(true);
  });

  it('loi: highlightLegalTerms = true', () => {
    expect(result.loi.loi?.highlightLegalTerms).toBe(true);
  });

  it('loi: versions (amendment history) is undefined for attorney', () => {
    expect(result.loi.loi?.versions).toBeUndefined();
  });
});

// ── Title ─────────────────────────────────────────────────────────────────────

describe('projectDealForSourceLOI — Title', () => {
  const result = projectDealForSourceLOI(bridgewaterFlats, titleViewer);

  it('sourcing: isFullView = false', () => {
    expect(result.sourcing.propertyView.isFullView).toBe(false);
  });

  it('loi: hasAccess = true (title sees LOI summary)', () => {
    expect(result.loi.hasAccess).toBe(true);
  });

  it('loi: contingencies is empty (title gets summary only)', () => {
    expect(result.loi.loi?.contingencies).toHaveLength(0);
  });

  it('loi: purchase price visible in summary', () => {
    expect(result.loi.loi?.purchasePrice).toBe(10_000_000);
  });
});

// ── LP Investor ───────────────────────────────────────────────────────────────

describe('projectDealForSourceLOI — LP Investor', () => {
  const result = projectDealForSourceLOI(bridgewaterFlats, lpViewer);

  it('sourcing: isFullView = false', () => {
    expect(result.sourcing.propertyView.isFullView).toBe(false);
  });

  it('loi: hasAccess = false', () => {
    expect(result.loi.hasAccess).toBe(false);
  });

  it('loi: noAccessReason is set', () => {
    expect(result.loi.noAccessReason).toBeTruthy();
  });

  it('loi: iois is empty (LP sees no IOI history)', () => {
    expect(result.loi.iois).toHaveLength(0);
  });

  it('loi: loi property is undefined', () => {
    expect(result.loi.loi).toBeUndefined();
  });
});

// ── Pure function contract ────────────────────────────────────────────────────

describe('projectDealForSourceLOI — pure function contract', () => {
  it('does not mutate the input deal', () => {
    const original = JSON.stringify(bridgewaterFlats);
    projectDealForSourceLOI(bridgewaterFlats, sponsorViewer);
    expect(JSON.stringify(bridgewaterFlats)).toBe(original);
  });

  it('returns a different object reference from the input deal', () => {
    const result = projectDealForSourceLOI(bridgewaterFlats, sponsorViewer);
    expect(result).not.toBe(bridgewaterFlats);
  });
});
