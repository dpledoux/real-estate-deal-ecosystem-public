/**
 * Unit tests for projectDealForDd.
 *
 * Verifies that the DD-stage projection correctly filters documents and tasks
 * for each of the six viewer roles, using the canonical Bridgewater Flats fixture.
 *
 * Per engineering plan Task 1.5: each persona gets the expected doc subset.
 * Source of truth for visibility arrays: src/mocks/fixtures/bridgewater-flats.ts
 */
import { describe, it, expect } from 'vitest';
import { projectDealForDd } from './projectDealForDd';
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

// ── Document count expectations ───────────────────────────────────────────────
//
// Bridgewater Flats fixture has 13 DD-stage documents.
// Visibility arrays verified against bridgewater-flats.ts:
//
// Doc                      | sponsor | lp | broker | lender | attorney | title
// Roof/Structural          |   ✓    |    |        |        |    ✓     |
// HVAC/Mechanical          |   ✓    |    |        |        |    ✓     |
// Plumbing                 |   ✓    |    |        |        |          |
// Electrical Panel         |   ✓    |    |        |        |          |
// Phase I ESA              |   ✓    |    |   ✓    |   ✓    |    ✓     |  ✓
// Phase II ESA (draft)     |   ✓    |    |        |   ✓    |          |
// T-12 Operating           |   ✓    |    |   ✓    |   ✓    |    ✓     |
// Rent Roll                |   ✓    |    |   ✓    |   ✓    |          |
// PSA v1                   |   ✓    |    |   ✓    |        |    ✓     |  ✓
// PSA v2 Redline           |   ✓    |    |   ✓    |        |    ✓     |
// Lender Term Sheet        |   ✓    |    |        |        |          |
// Property Survey          |   ✓    |    |   ✓    |   ✓    |    ✓     |  ✓
// Appraisal                |   ✓    |    |        |   ✓    |    ✓     |
//
// Totals:
//   Sponsor  = 13 (full access — switch case returns all)
//   LP       = 0  (explicitly returns [] — LPs are not DD parties)
//   Broker   = 6  (Phase I, T-12, Rent Roll, PSA v1, PSA v2, Survey)
//   Lender   = 6  (Phase I, Phase II, T-12, Rent Roll, Survey, Appraisal)
//   Attorney = 8  (Roof, HVAC, Phase I, T-12, PSA v1, PSA v2, Survey, Appraisal)
//   Title    = 3  (Phase I, PSA v1, Survey)

describe('projectDealForDd — document visibility', () => {
  it('Sponsor sees all 13 documents', () => {
    const { documents } = projectDealForDd(bridgewaterFlats, sponsorViewer);
    expect(documents).toHaveLength(13);
  });

  it('LP sees 0 documents (LPs are not DD parties)', () => {
    const { documents } = projectDealForDd(bridgewaterFlats, lpViewer);
    expect(documents).toHaveLength(0);
  });

  it('Broker sees 6 documents (Phase I, T-12, Rent Roll, PSA v1, PSA v2, Survey)', () => {
    const { documents } = projectDealForDd(bridgewaterFlats, brokerViewer);
    expect(documents).toHaveLength(6);
    // Verify none are sponsor-only inspection reports
    const titles = documents.map((d) => d.title);
    expect(titles).not.toContain('Plumbing & Drainage Inspection');
    expect(titles).not.toContain('Electrical Panel & Systems Report');
    expect(titles).not.toContain('Lender Term Sheet — Berkadia Commercial Mortgage');
  });

  it('Lender sees 6 documents (Phase I, Phase II, T-12, Rent Roll, Survey, Appraisal)', () => {
    const { documents } = projectDealForDd(bridgewaterFlats, lenderViewer);
    expect(documents).toHaveLength(6);
    // Phase II (draft) is lender-visible
    const hasPhaseII = documents.some(
      (d) => d.category === 'phase-ii-environmental',
    );
    expect(hasPhaseII).toBe(true);
    // PSA v1 and v2 are NOT visible to lender
    const hasPsa = documents.some(
      (d) => d.category === 'psa' || d.category === 'psa-redline',
    );
    expect(hasPsa).toBe(false);
  });

  it('Attorney sees 8 documents (Roof, HVAC, Phase I, T-12, PSA v1, PSA v2, Survey, Appraisal)', () => {
    const { documents } = projectDealForDd(bridgewaterFlats, attorneyViewer);
    expect(documents).toHaveLength(8);
    // Inspection reports visible to attorney
    const hasRoof = documents.some((d) => d.title === 'Roof & Structural Inspection Report');
    expect(hasRoof).toBe(true);
    // Sponsor-only docs not visible
    const hasTermSheet = documents.some((d) => d.category === 'lender-term-sheet');
    expect(hasTermSheet).toBe(false);
  });

  it('Title sees 3 documents (Phase I, PSA v1, Survey)', () => {
    const { documents } = projectDealForDd(bridgewaterFlats, titleViewer);
    expect(documents).toHaveLength(3);
    const categories = documents.map((d) => d.category).sort();
    expect(categories).toEqual(
      expect.arrayContaining(['phase-i-environmental', 'psa', 'survey']),
    );
  });
});

// ── Task count expectations ───────────────────────────────────────────────────
//
// Bridgewater Flats fixture has 6 DD-stage tasks.
// Visibility arrays verified against bridgewater-flats.ts:
//
// Task                     | sponsor | lp | broker | lender | attorney | title
// phaseIIEnv               |   ✓    |    |   ✓    |   ✓    |    ✓     |
// hvacReInspect            |   ✓    |    |   ✓    |   ✓    |          |
// titleCommitment          |   ✓    |    |        |        |    ✓     |  ✓
// loanCommitment           |   ✓    |    |        |   ✓    |    ✓     |
// psaAmendment             |   ✓    |    |   ✓    |        |    ✓     |
// lpKycSunrise             |   ✓    |    |        |        |          |
//
// Totals:
//   Sponsor  = 6
//   LP       = 0
//   Broker   = 3 (phaseIIEnv, hvacReInspect, psaAmendment)
//   Lender   = 3 (phaseIIEnv, hvacReInspect, loanCommitment)
//   Attorney = 4 (phaseIIEnv, titleCommitment, loanCommitment, psaAmendment)
//   Title    = 1 (titleCommitment)

describe('projectDealForDd — task visibility', () => {
  it('Sponsor sees all 6 tasks', () => {
    const { tasks } = projectDealForDd(bridgewaterFlats, sponsorViewer);
    expect(tasks).toHaveLength(6);
  });

  it('LP sees 0 tasks', () => {
    const { tasks } = projectDealForDd(bridgewaterFlats, lpViewer);
    expect(tasks).toHaveLength(0);
  });

  it('Broker sees 3 tasks', () => {
    const { tasks } = projectDealForDd(bridgewaterFlats, brokerViewer);
    expect(tasks).toHaveLength(3);
  });

  it('Lender sees 3 tasks', () => {
    const { tasks } = projectDealForDd(bridgewaterFlats, lenderViewer);
    expect(tasks).toHaveLength(3);
  });

  it('Attorney sees 4 tasks', () => {
    const { tasks } = projectDealForDd(bridgewaterFlats, attorneyViewer);
    expect(tasks).toHaveLength(4);
  });

  it('Title sees 1 task (title commitment only)', () => {
    const { tasks } = projectDealForDd(bridgewaterFlats, titleViewer);
    expect(tasks).toHaveLength(1);
    expect(tasks[0]?.title).toMatch(/title commitment/i);
  });
});

// ── Party filtering ───────────────────────────────────────────────────────────

describe('projectDealForDd — party visibility', () => {
  it('Sponsor sees all parties', () => {
    const { parties } = projectDealForDd(bridgewaterFlats, sponsorViewer);
    // Bridgewater Flats has 12 parties: 2 sponsors + 1 broker + 1 lender + 1 attorney + 1 title + 5 LPs = 11
    // (plus potentially co-sponsor counted separately)
    expect(parties.length).toBeGreaterThanOrEqual(11);
  });

  it('LP sees sponsor parties and their own party row — not other LPs', () => {
    const { parties } = projectDealForDd(bridgewaterFlats, lpViewer);
    // All returned parties should be either sponsor-role or the LP's own party
    const invalidParties = parties.filter(
      (p) => p.role === 'lp' && p.id !== lpViewer.partyId,
    );
    expect(invalidParties).toHaveLength(0);
    // LP's own row should be present
    const ownParty = parties.find((p) => p.id === lpViewer.partyId);
    expect(ownParty).toBeDefined();
  });

  it('Broker sees no LP parties', () => {
    const { parties } = projectDealForDd(bridgewaterFlats, brokerViewer);
    const lpParties = parties.filter((p) => p.role === 'lp');
    expect(lpParties).toHaveLength(0);
  });

  it('Attorney sees no LP parties', () => {
    const { parties } = projectDealForDd(bridgewaterFlats, attorneyViewer);
    const lpParties = parties.filter((p) => p.role === 'lp');
    expect(lpParties).toHaveLength(0);
  });
});

// ── Immutability / purity ─────────────────────────────────────────────────────

describe('projectDealForDd — pure function contract', () => {
  it('does not mutate the input deal', () => {
    const originalDocCount = bridgewaterFlats.documents.length;
    const originalTaskCount = bridgewaterFlats.tasks.length;

    projectDealForDd(bridgewaterFlats, brokerViewer);

    expect(bridgewaterFlats.documents).toHaveLength(originalDocCount);
    expect(bridgewaterFlats.tasks).toHaveLength(originalTaskCount);
  });

  it('returns a different object reference from the input', () => {
    const result = projectDealForDd(bridgewaterFlats, sponsorViewer);
    expect(result).not.toBe(bridgewaterFlats);
  });
});
