/**
 * Unit tests for projectDealForAMExit.
 *
 * Verifies AM + Exit projection role-gating using the canonical
 * Bridgewater Flats fixture.
 *
 * Role-gating rules:
 *   Sponsor  — full access: 12 NOI records, 3 covenant reports, exit strategy, 4 distributions
 *   LP       — summary only: ytdNoi, latestDscr, nextDistributionStatus + distribution list
 *   Broker / Lender / Attorney / Title — hasAccess = false
 */
import { describe, it, expect } from 'vitest';
import { projectDealForAMExit } from './projectDealForAMExit';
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

// ── Sponsor ───────────────────────────────────────────────────────────────────

describe('projectDealForAMExit — Sponsor', () => {
  const result = projectDealForAMExit(bridgewaterFlats, sponsorViewer);

  it('hasAccess = true', () => {
    expect(result.hasAccess).toBe(true);
  });

  it('NOI records: 12 months (Jan–Dec 2027)', () => {
    expect(result.noiRecords).toHaveLength(12);
  });

  it('NOI records: first month is 2027-01', () => {
    expect(result.noiRecords?.[0]?.month).toBe('2027-01');
  });

  it('NOI records: last month is 2027-12', () => {
    expect(result.noiRecords?.[11]?.month).toBe('2027-12');
  });

  it('NOI records: all have budget, actual, variancePct', () => {
    const records = result.noiRecords ?? [];
    for (const r of records) {
      expect(typeof r.budgetNoi).toBe('number');
      expect(typeof r.actualNoi).toBe('number');
      expect(typeof r.variancePct).toBe('number');
    }
  });

  it('covenant reports: 3 quarterly reports', () => {
    expect(result.covenantReports).toHaveLength(3);
  });

  it('covenant reports: DSCR trend 1.38 → 1.42 → 1.45', () => {
    const reports = result.covenantReports ?? [];
    expect(reports[0]?.dscr).toBe(1.38);
    expect(reports[1]?.dscr).toBe(1.42);
    expect(reports[2]?.dscr).toBe(1.45);
  });

  it('covenant reports: all on-track', () => {
    const reports = result.covenantReports ?? [];
    expect(reports.every((r) => r.status === 'on-track')).toBe(true);
  });

  it('exit strategy: sale selected', () => {
    expect(result.exitStrategy?.selectedStrategy).toBe('sale');
  });

  it('exit strategy: target exit date is Q4 2030', () => {
    const exitDate = result.exitStrategy?.targetExitDate;
    expect(exitDate).toBeDefined();
    expect(exitDate!.startsWith('2030')).toBe(true);
  });

  it('exit strategy: projected exit price is $13.5M', () => {
    expect(result.exitStrategy?.projectedExitPrice).toBe(13_500_000);
  });

  it('exit strategy: exit cap rate is 4.5%', () => {
    expect(result.exitStrategy?.exitCapRate).toBe(0.045);
  });

  it('distributions: 4 past distributions', () => {
    expect(result.distributions).toHaveLength(4);
  });

  it('distributions: all paid status', () => {
    const dists = result.distributions ?? [];
    expect(dists.every((d) => d.status === 'paid')).toBe(true);
  });

  it('distributions: Q1 2028 per-LP amount is $15,000', () => {
    const q1 = result.distributions?.find((d) => d.period === 'Q1 2028');
    expect(q1?.amountPerLp).toBe(15_000);
  });

  it('lpSummary: undefined for sponsor', () => {
    expect(result.lpSummary).toBeUndefined();
  });

  it('canSeeExitDetails = true', () => {
    expect(result.canSeeExitDetails).toBe(true);
  });

  it('canSeeCovenantReports = true', () => {
    expect(result.canSeeCovenantReports).toBe(true);
  });

  it('canSeeDistributions = true', () => {
    expect(result.canSeeDistributions).toBe(true);
  });
});

// ── LP Investor ───────────────────────────────────────────────────────────────

describe('projectDealForAMExit — LP Investor', () => {
  const result = projectDealForAMExit(bridgewaterFlats, lpViewer);

  it('hasAccess = true', () => {
    expect(result.hasAccess).toBe(true);
  });

  it('noiRecords: undefined (LP does not see monthly breakdown)', () => {
    expect(result.noiRecords).toBeUndefined();
  });

  it('covenantReports: undefined (LP does not see full covenant reports)', () => {
    expect(result.covenantReports).toBeUndefined();
  });

  it('exitStrategy: undefined (LP does not see exit strategy)', () => {
    expect(result.exitStrategy).toBeUndefined();
  });

  it('lpSummary: defined', () => {
    expect(result.lpSummary).toBeDefined();
  });

  it('lpSummary: ytdNoi is sum of all 12 months actuals', () => {
    // Sum from fixture: 40200+41100+43200+42800+44100+45600+46200+46800+47500+48100+49200+50100
    const expected =
      40_200 + 41_100 + 43_200 + 42_800 + 44_100 + 45_600 +
      46_200 + 46_800 + 47_500 + 48_100 + 49_200 + 50_100;
    expect(result.lpSummary?.ytdNoi).toBe(expected);
  });

  it('lpSummary: latestDscr is 1.45 (Q3 2027 — most recent report)', () => {
    expect(result.lpSummary?.latestDscr).toBe(1.45);
  });

  it('lpSummary: nextDistributionStatus is Pending (no projected distributions)', () => {
    // All fixture distributions are "paid", so next is Pending
    expect(result.lpSummary?.nextDistributionStatus).toBe('Pending');
  });

  it('distributions: LP sees full distribution list (4 entries)', () => {
    expect(result.distributions).toHaveLength(4);
  });

  it('canSeeExitDetails = false', () => {
    expect(result.canSeeExitDetails).toBe(false);
  });

  it('canSeeCovenantReports = false', () => {
    expect(result.canSeeCovenantReports).toBe(false);
  });

  it('canSeeDistributions = true', () => {
    expect(result.canSeeDistributions).toBe(true);
  });
});

// ── Blocked personas ──────────────────────────────────────────────────────────

describe('projectDealForAMExit — Broker (blocked)', () => {
  const result = projectDealForAMExit(bridgewaterFlats, brokerViewer);

  it('hasAccess = false', () => {
    expect(result.hasAccess).toBe(false);
  });

  it('noAccessReason is set', () => {
    expect(result.noAccessReason).toBeTruthy();
  });

  it('all data fields are undefined', () => {
    expect(result.noiRecords).toBeUndefined();
    expect(result.covenantReports).toBeUndefined();
    expect(result.exitStrategy).toBeUndefined();
    expect(result.distributions).toBeUndefined();
    expect(result.lpSummary).toBeUndefined();
  });
});

describe('projectDealForAMExit — Lender (blocked)', () => {
  const result = projectDealForAMExit(bridgewaterFlats, lenderViewer);

  it('hasAccess = false', () => {
    expect(result.hasAccess).toBe(false);
  });
});

describe('projectDealForAMExit — Attorney (blocked)', () => {
  const result = projectDealForAMExit(bridgewaterFlats, attorneyViewer);

  it('hasAccess = false', () => {
    expect(result.hasAccess).toBe(false);
  });
});

describe('projectDealForAMExit — Title (blocked)', () => {
  const result = projectDealForAMExit(bridgewaterFlats, titleViewer);

  it('hasAccess = false', () => {
    expect(result.hasAccess).toBe(false);
  });
});

// ── Pure function contract ────────────────────────────────────────────────────

describe('projectDealForAMExit — pure function contract', () => {
  it('does not mutate the input deal', () => {
    const original = JSON.stringify(bridgewaterFlats);
    projectDealForAMExit(bridgewaterFlats, sponsorViewer);
    expect(JSON.stringify(bridgewaterFlats)).toBe(original);
  });

  it('returns a different object reference from the input deal', () => {
    const result = projectDealForAMExit(bridgewaterFlats, sponsorViewer);
    expect(result).not.toBe(bridgewaterFlats);
  });
});
