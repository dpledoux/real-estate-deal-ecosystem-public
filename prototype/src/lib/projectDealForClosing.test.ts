/**
 * Unit tests for projectDealForClosing.
 *
 * Verifies that the closing projection correctly filters checklist items,
 * lender conditions, title commitment, recording status, and action flags
 * for each of the six viewer roles, using the canonical Bridgewater Flats fixture.
 *
 * Role-gating rules (from P10.4):
 *   - Sponsor: full checklist (12 items), all lender conditions, full title,
 *     recording status. canUpdateChecklist=true, all other flags=false.
 *   - Attorney: full checklist, lender conditions (read-only), full title
 *     (canUpdateTitle=true), recording (read-only). canUpdateChecklist=true.
 *   - Title: title-category items only (~4), title + recording (full, can update).
 *     No lender conditions.
 *   - Lender: lender-category items only (~4), all lender conditions (can update),
 *     title summary (no edit), no recording.
 *   - Broker: broker-category items only (~1), no conditions, no title, no recording.
 *   - LP: hasAccess=false.
 *
 * Checklist categories in fixture:
 *   - legal:  #1 PSA Signature (sponsor), #11 Deed Prepared (attorney)
 *   - title:  #2 Title Commitment Review, #3 Survey Acceptance, #9 Closing Statement,
 *             #10 Wire Instructions, #12 Recording Instructions
 *   - lender: #5 Lender Commitment Confirm, #6 Appraisal Received, #7 Insurance Binder,
 *             #8 Loan Docs Prepared
 *   - broker: #4 Final Walkthrough
 *
 * Total fixture: 12 checklist items.
 */
import { describe, it, expect } from 'vitest';
import { projectDealForClosing } from './projectDealForClosing';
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

// ── Access control ────────────────────────────────────────────────────────────

describe('projectDealForClosing — access control', () => {
  it('Sponsor has access', () => {
    const { hasAccess } = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    expect(hasAccess).toBe(true);
  });

  it('Attorney has access', () => {
    const { hasAccess } = projectDealForClosing(bridgewaterFlats, attorneyViewer);
    expect(hasAccess).toBe(true);
  });

  it('Title has access', () => {
    const { hasAccess } = projectDealForClosing(bridgewaterFlats, titleViewer);
    expect(hasAccess).toBe(true);
  });

  it('Lender has access', () => {
    const { hasAccess } = projectDealForClosing(bridgewaterFlats, lenderViewer);
    expect(hasAccess).toBe(true);
  });

  it('Broker has access', () => {
    const { hasAccess } = projectDealForClosing(bridgewaterFlats, brokerViewer);
    expect(hasAccess).toBe(true);
  });

  it('LP has no access', () => {
    const { hasAccess } = projectDealForClosing(bridgewaterFlats, lpViewer);
    expect(hasAccess).toBe(false);
  });

  it('LP no-access projection has a noAccessReason', () => {
    const { noAccessReason } = projectDealForClosing(bridgewaterFlats, lpViewer);
    expect(noAccessReason).toBeDefined();
    expect(noAccessReason!.length).toBeGreaterThan(0);
  });
});

// ── Closing checklist filtering ───────────────────────────────────────────────

describe('projectDealForClosing — checklist visibility', () => {
  it('Sponsor sees all 12 checklist items', () => {
    const { closingChecklist } = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    expect(closingChecklist).toHaveLength(12);
  });

  it('Attorney sees all 12 checklist items', () => {
    const { closingChecklist } = projectDealForClosing(bridgewaterFlats, attorneyViewer);
    expect(closingChecklist).toHaveLength(12);
  });

  it('Title sees only title-category checklist items', () => {
    const { closingChecklist } = projectDealForClosing(bridgewaterFlats, titleViewer);
    // All returned items should have category='title'
    expect(closingChecklist.every((i) => i.category === 'title')).toBe(true);
    // There are 5 title-category items in the fixture
    expect(closingChecklist).toHaveLength(5);
  });

  it('Lender sees only lender-category checklist items', () => {
    const { closingChecklist } = projectDealForClosing(bridgewaterFlats, lenderViewer);
    expect(closingChecklist.every((i) => i.category === 'lender')).toBe(true);
    // There are 4 lender-category items in the fixture
    expect(closingChecklist).toHaveLength(4);
  });

  it('Broker sees only broker-category checklist items', () => {
    const { closingChecklist } = projectDealForClosing(bridgewaterFlats, brokerViewer);
    expect(closingChecklist.every((i) => i.category === 'broker')).toBe(true);
    // There is 1 broker-category item in the fixture (Final Walkthrough)
    expect(closingChecklist).toHaveLength(1);
  });

  it('LP sees 0 checklist items', () => {
    const { closingChecklist } = projectDealForClosing(bridgewaterFlats, lpViewer);
    expect(closingChecklist).toHaveLength(0);
  });
});

// ── Lender conditions ─────────────────────────────────────────────────────────
//
// Bridgewater Flats has 8 lender conditions.
// Sponsor, Attorney, Lender see all 8.
// Title, Broker, LP see 0.

describe('projectDealForClosing — lender conditions', () => {
  it('Sponsor sees all 8 lender conditions', () => {
    const { lenderConditions } = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    expect(lenderConditions).toHaveLength(8);
  });

  it('Attorney sees all 8 lender conditions', () => {
    const { lenderConditions } = projectDealForClosing(bridgewaterFlats, attorneyViewer);
    expect(lenderConditions).toHaveLength(8);
  });

  it('Lender sees all 8 lender conditions', () => {
    const { lenderConditions } = projectDealForClosing(bridgewaterFlats, lenderViewer);
    expect(lenderConditions).toHaveLength(8);
  });

  it('Title sees 0 lender conditions', () => {
    const { lenderConditions } = projectDealForClosing(bridgewaterFlats, titleViewer);
    expect(lenderConditions).toHaveLength(0);
  });

  it('Broker sees 0 lender conditions', () => {
    const { lenderConditions } = projectDealForClosing(bridgewaterFlats, brokerViewer);
    expect(lenderConditions).toHaveLength(0);
  });

  it('LP sees 0 lender conditions', () => {
    const { lenderConditions } = projectDealForClosing(bridgewaterFlats, lpViewer);
    expect(lenderConditions).toHaveLength(0);
  });
});

// ── Title commitment visibility ───────────────────────────────────────────────

describe('projectDealForClosing — title commitment visibility', () => {
  it('Sponsor sees the title commitment', () => {
    const { titleCommitment } = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    expect(titleCommitment).toBeDefined();
  });

  it('Attorney sees the title commitment', () => {
    const { titleCommitment } = projectDealForClosing(bridgewaterFlats, attorneyViewer);
    expect(titleCommitment).toBeDefined();
  });

  it('Lender sees the title commitment', () => {
    const { titleCommitment } = projectDealForClosing(bridgewaterFlats, lenderViewer);
    expect(titleCommitment).toBeDefined();
  });

  it('Title sees the title commitment', () => {
    const { titleCommitment } = projectDealForClosing(bridgewaterFlats, titleViewer);
    expect(titleCommitment).toBeDefined();
  });

  it('Broker does not see the title commitment', () => {
    const { titleCommitment } = projectDealForClosing(bridgewaterFlats, brokerViewer);
    expect(titleCommitment).toBeUndefined();
  });

  it('LP does not see the title commitment', () => {
    const { titleCommitment } = projectDealForClosing(bridgewaterFlats, lpViewer);
    expect(titleCommitment).toBeUndefined();
  });

  it('Title commitment has the correct status from the fixture', () => {
    const { titleCommitment } = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    expect(titleCommitment!.status).toBe('exceptions-pending');
    expect(titleCommitment!.exceptions).toHaveLength(3);
  });

  it('Title commitment has one unresolved exception', () => {
    const { titleCommitment } = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    const unresolved = titleCommitment!.exceptions.filter(
      (ex) => ex.resolvedStatus === 'unresolved',
    );
    expect(unresolved).toHaveLength(1);
  });
});

// ── Recording status visibility ───────────────────────────────────────────────

describe('projectDealForClosing — recording status visibility', () => {
  it('Sponsor sees recording status', () => {
    const { recordingStatus } = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    expect(recordingStatus).toBeDefined();
  });

  it('Attorney sees recording status', () => {
    const { recordingStatus } = projectDealForClosing(bridgewaterFlats, attorneyViewer);
    expect(recordingStatus).toBeDefined();
  });

  it('Title sees recording status', () => {
    const { recordingStatus } = projectDealForClosing(bridgewaterFlats, titleViewer);
    expect(recordingStatus).toBeDefined();
  });

  it('Lender does not see recording status', () => {
    const { recordingStatus } = projectDealForClosing(bridgewaterFlats, lenderViewer);
    expect(recordingStatus).toBeUndefined();
  });

  it('Broker does not see recording status', () => {
    const { recordingStatus } = projectDealForClosing(bridgewaterFlats, brokerViewer);
    expect(recordingStatus).toBeUndefined();
  });

  it('Recording status has 6 milestones', () => {
    const { recordingStatus } = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    expect(recordingStatus!.milestones).toHaveLength(6);
  });
});

// ── Action flags ──────────────────────────────────────────────────────────────

describe('projectDealForClosing — action flags', () => {
  it('Sponsor: canUpdateChecklist=true, canUpdateConditions=false, canUpdateTitle=false, canUpdateRecording=false', () => {
    const projection = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    expect(projection.canUpdateChecklist).toBe(true);
    expect(projection.canUpdateConditions).toBe(false);
    expect(projection.canUpdateTitle).toBe(false);
    expect(projection.canUpdateRecording).toBe(false);
  });

  it('Attorney: canUpdateChecklist=true, canUpdateTitle=true, canUpdateConditions=false, canUpdateRecording=false', () => {
    const projection = projectDealForClosing(bridgewaterFlats, attorneyViewer);
    expect(projection.canUpdateChecklist).toBe(true);
    expect(projection.canUpdateTitle).toBe(true);
    expect(projection.canUpdateConditions).toBe(false);
    expect(projection.canUpdateRecording).toBe(false);
  });

  it('Title: canUpdateTitle=true, canUpdateRecording=true, canUpdateChecklist=true, canUpdateConditions=false', () => {
    const projection = projectDealForClosing(bridgewaterFlats, titleViewer);
    expect(projection.canUpdateTitle).toBe(true);
    expect(projection.canUpdateRecording).toBe(true);
    expect(projection.canUpdateChecklist).toBe(true);
    expect(projection.canUpdateConditions).toBe(false);
  });

  it('Lender: canUpdateConditions=true, canUpdateChecklist=true, canUpdateTitle=false, canUpdateRecording=false', () => {
    const projection = projectDealForClosing(bridgewaterFlats, lenderViewer);
    expect(projection.canUpdateConditions).toBe(true);
    expect(projection.canUpdateChecklist).toBe(true);
    expect(projection.canUpdateTitle).toBe(false);
    expect(projection.canUpdateRecording).toBe(false);
  });

  it('Broker: all update flags false', () => {
    const projection = projectDealForClosing(bridgewaterFlats, brokerViewer);
    expect(projection.canUpdateChecklist).toBe(false);
    expect(projection.canUpdateConditions).toBe(false);
    expect(projection.canUpdateTitle).toBe(false);
    expect(projection.canUpdateRecording).toBe(false);
  });

  it('LP: all update flags false', () => {
    const projection = projectDealForClosing(bridgewaterFlats, lpViewer);
    expect(projection.canUpdateChecklist).toBe(false);
    expect(projection.canUpdateConditions).toBe(false);
    expect(projection.canUpdateTitle).toBe(false);
    expect(projection.canUpdateRecording).toBe(false);
  });
});

// ── Closing date propagation ──────────────────────────────────────────────────

describe('projectDealForClosing — closing date', () => {
  it('Sponsor sees the closing date', () => {
    const { closingDate } = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    expect(closingDate).toBeDefined();
    // Fixture: '2025-11-28T14:00:00Z'
    expect(closingDate).toBe('2025-11-28T14:00:00Z');
  });

  it('LP does not see the closing date', () => {
    const { closingDate } = projectDealForClosing(bridgewaterFlats, lpViewer);
    expect(closingDate).toBeUndefined();
  });
});

// ── Immutability / purity ─────────────────────────────────────────────────────

describe('projectDealForClosing — pure function contract', () => {
  it('does not mutate the input deal', () => {
    const originalChecklistCount = bridgewaterFlats.closingChecklist.length;
    const originalConditionsCount = bridgewaterFlats.lenderConditions.length;

    projectDealForClosing(bridgewaterFlats, brokerViewer);

    expect(bridgewaterFlats.closingChecklist).toHaveLength(originalChecklistCount);
    expect(bridgewaterFlats.lenderConditions).toHaveLength(originalConditionsCount);
  });

  it('returns a different object reference from the input', () => {
    const result = projectDealForClosing(bridgewaterFlats, sponsorViewer);
    expect(result).not.toBe(bridgewaterFlats);
  });
});
