/**
 * Canonical deal fixture — Bridgewater Flats
 * Source of truth: product/strategy/canonical-deal.md
 *
 * ALL numbers must match the Number Sanity Reference in canonical-deal.md.
 * Do not invent alternative figures — correct canonical-deal.md first.
 */
import { type Deal } from '@/schemas/Deal';
import {
  type ClosingChecklistItem,
  type LenderCondition,
  type TitleCommitment,
  type RecordingStatus,
} from '@/schemas/Closing';
import { type Ioi, type Loi } from '@/schemas/Sourcing';
import {
  type AssetManagementData,
  type NOIRecord,
  type CovenantReport,
  type Distribution,
} from '@/schemas/AssetManagement';

// ── Stable UUIDs for Bridgewater Flats parties ──────────────────────────────
// These IDs are referenced by PersonaContext.tsx — keep in sync.
export const PARTY_IDS = {
  sponsorDelgado:   '550e8400-e29b-41d4-a716-446655440001',
  coSponsorHolt:    '550e8400-e29b-41d4-a716-446655440002',
  brokerCastellano: '550e8400-e29b-41d4-a716-446655440003',
  lenderOkafor:     '550e8400-e29b-41d4-a716-446655440004',
  attorneyNkemdirim:'550e8400-e29b-41d4-a716-446655440005',
  titleWeston:      '550e8400-e29b-41d4-a716-446655440006',
  lpSunrise:        '550e8400-e29b-41d4-a716-446655440010',
  lpChen:           '550e8400-e29b-41d4-a716-446655440011',
  lpHarrington:     '550e8400-e29b-41d4-a716-446655440012',
  lpPatel:          '550e8400-e29b-41d4-a716-446655440013',
  lpRidgemont:      '550e8400-e29b-41d4-a716-446655440014',
} as const;

// ── Document IDs ─────────────────────────────────────────────────────────────
export const DOC_IDS = {
  // Inspection category
  roofStructural:   '660e8400-e29b-41d4-a716-446655440101',
  hvacMechanical:   '660e8400-e29b-41d4-a716-446655440102',
  plumbing:         '660e8400-e29b-41d4-a716-446655440103',
  electricalPanel:  '660e8400-e29b-41d4-a716-446655440104',
  // Environmental category
  phaseI:           '660e8400-e29b-41d4-a716-446655440105',
  phaseII:          '660e8400-e29b-41d4-a716-446655440106',
  // Financial category
  t12Operating:     '660e8400-e29b-41d4-a716-446655440107',
  rentRoll:         '660e8400-e29b-41d4-a716-446655440108',
  // Legal / PSA
  psaV1:            '660e8400-e29b-41d4-a716-446655440109',
  psaV2Redline:     '660e8400-e29b-41d4-a716-446655440110',
  // Lender
  lenderTermSheet:  '660e8400-e29b-41d4-a716-446655440111',
  // Survey
  propertySurvey:   '660e8400-e29b-41d4-a716-446655440112',
  // Appraisal
  appraisal:        '660e8400-e29b-41d4-a716-446655440113',
} as const;

// ── Offering Document IDs ────────────────────────────────────────────────────
export const OFFERING_DOC_IDS = {
  ppm:                  'ee000001-0000-4000-8000-000000000001',
  subscriptionAgreement:'ee000001-0000-4000-8000-000000000002',
  capitalCallInstructions: 'ee000001-0000-4000-8000-000000000003',
  accreditationForm:    'ee000001-0000-4000-8000-000000000004',
} as const;

// ── Deal Capital Call IDs ─────────────────────────────────────────────────────
export const DEAL_CAPITAL_CALL_IDS = {
  call1: 'dc000001-0000-4000-8000-000000000001',
  call2: 'dc000001-0000-4000-8000-000000000002',
} as const;

// ── Task IDs ──────────────────────────────────────────────────────────────────
export const TASK_IDS = {
  phaseIIEnv:        '770e8400-e29b-41d4-a716-446655440201',
  hvacReInspect:     '770e8400-e29b-41d4-a716-446655440202',
  titleCommitment:   '770e8400-e29b-41d4-a716-446655440203',
  loanCommitment:    '770e8400-e29b-41d4-a716-446655440204',
  psaAmendment:      '770e8400-e29b-41d4-a716-446655440205',
  lpKycSunrise:      '770e8400-e29b-41d4-a716-446655440206',
} as const;

// ── IOI IDs ───────────────────────────────────────────────────────────────────
export const IOI_IDS = {
  ioi1: 'b0100001-0000-4000-8000-000000000001',
  ioi2: 'b0100001-0000-4000-8000-000000000002',
} as const;

// ── SDA Model ID ──────────────────────────────────────────────────────────────
const SDA_ID = '880e8400-e29b-41d4-a716-446655440301';
const DEAL_ID = '990e8400-e29b-41d4-a716-446655440001';
const PROPERTY_ID = '990e8400-e29b-41d4-a716-446655440002';

// ── Closing Checklist IDs ─────────────────────────────────────────────────────
export const CLOSING_CHECKLIST_IDS = {
  psaSignature:              'cc100001-0000-4000-8000-000000000001',
  titleCommitmentReview:     'cc100001-0000-4000-8000-000000000002',
  surveyAcceptance:          'cc100001-0000-4000-8000-000000000003',
  finalWalkthrough:          'cc100001-0000-4000-8000-000000000004',
  lenderCommitmentConfirm:   'cc100001-0000-4000-8000-000000000005',
  appraisalReceived:         'cc100001-0000-4000-8000-000000000006',
  insuranceBinder:           'cc100001-0000-4000-8000-000000000007',
  loanDocsPrepared:          'cc100001-0000-4000-8000-000000000008',
  closingStatementPrepared:  'cc100001-0000-4000-8000-000000000009',
  wireInstructionsConfirmed: 'cc100001-0000-4000-8000-000000000010',
  deedPrepared:              'cc100001-0000-4000-8000-000000000011',
  recordingInstructionsReady:'cc100001-0000-4000-8000-000000000012',
} as const;

// ── Lender Condition IDs ──────────────────────────────────────────────────────
export const LENDER_CONDITION_IDS = {
  titlePolicy:          '1c100001-0000-4000-8000-000000000001',
  surveyAcceptable:     '1c100001-0000-4000-8000-000000000002',
  appraisalAcceptable:  '1c100001-0000-4000-8000-000000000003',
  altaInsuranceBinder:  '1c100001-0000-4000-8000-000000000004',
  loanDocsSigned:       '1c100001-0000-4000-8000-000000000005',
  closingDisclosure:    '1c100001-0000-4000-8000-000000000006',
  finalWalkthroughOk:   '1c100001-0000-4000-8000-000000000007',
  noMaterialAdverseChange: '1c100001-0000-4000-8000-000000000008',
} as const;

// ── Title Exception IDs ───────────────────────────────────────────────────────
export const TITLE_EXCEPTION_IDS = {
  priorMortgageLien:   '4e100001-0000-4000-8000-000000000001',
  utilityEasement:     '4e100001-0000-4000-8000-000000000002',
  hoaLien:             '4e100001-0000-4000-8000-000000000003',
} as const;

// ── Recording Milestone IDs ───────────────────────────────────────────────────
export const RECORDING_MILESTONE_IDS = {
  deedPrepared:   'a0100001-0000-4000-8000-000000000001',
  deedSigned:     'a0100001-0000-4000-8000-000000000002',
  recInstructions:'a0100001-0000-4000-8000-000000000003',
  deedSubmitted:  'a0100001-0000-4000-8000-000000000004',
  recordingPending:'a0100001-0000-4000-8000-000000000005',
  recordingComplete:'a0100001-0000-4000-8000-000000000006',
} as const;

// ── Asset Management + Exit IDs ──────────────────────────────────────────────
export const COVENANT_REPORT_IDS = {
  q1_2027: 'e0100001-0000-4000-8000-000000000001',
  q2_2027: 'e0100001-0000-4000-8000-000000000002',
  q3_2027: 'e0100001-0000-4000-8000-000000000003',
} as const;

export const DISTRIBUTION_IDS = {
  q1_2028: 'f0100001-0000-4000-8000-000000000001',
  q2_2028: 'f0100001-0000-4000-8000-000000000002',
  q3_2028: 'f0100001-0000-4000-8000-000000000003',
  q4_2028: 'f0100001-0000-4000-8000-000000000004',
} as const;

// ── 12 months of NOI actuals vs. budget (Jan–Dec 2027) ───────────────────────
// Base: $500K T-12 NOI → $41,667/month target. Stabilization underway.
// Monthly figures reflect value-add improvements pushing occupancy from 94% to 96%.
const noiRecords: NOIRecord[] = [
  { month: '2027-01', budgetNoi: 41_667, actualNoi: 40_200, variancePct: -0.035 },
  { month: '2027-02', budgetNoi: 41_667, actualNoi: 41_100, variancePct: -0.014 },
  { month: '2027-03', budgetNoi: 42_500, actualNoi: 43_200, variancePct:  0.016 },
  { month: '2027-04', budgetNoi: 42_500, actualNoi: 42_800, variancePct:  0.007 },
  { month: '2027-05', budgetNoi: 43_333, actualNoi: 44_100, variancePct:  0.018 },
  { month: '2027-06', budgetNoi: 43_333, actualNoi: 45_600, variancePct:  0.052 },
  { month: '2027-07', budgetNoi: 45_000, actualNoi: 46_200, variancePct:  0.027 },
  { month: '2027-08', budgetNoi: 45_000, actualNoi: 46_800, variancePct:  0.040 },
  { month: '2027-09', budgetNoi: 46_667, actualNoi: 47_500, variancePct:  0.018 },
  { month: '2027-10', budgetNoi: 46_667, actualNoi: 48_100, variancePct:  0.031 },
  { month: '2027-11', budgetNoi: 48_333, actualNoi: 49_200, variancePct:  0.018 },
  { month: '2027-12', budgetNoi: 48_333, actualNoi: 50_100, variancePct:  0.037 },
];

// ── Quarterly covenant reports ────────────────────────────────────────────────
// Berkadia covenant: DSCR >= 1.25x; LTV <= 65%. Trending above threshold.
// Debt service: $6.5M at 4.75% / 25yr amortization = ~$440K/yr = $110K/quarter
const covenantReports: CovenantReport[] = [
  {
    id: COVENANT_REPORT_IDS.q1_2027,
    period: 'Q1 2027',
    reportedAt: '2027-04-15T10:00:00Z',
    dscr: 1.38,
    ltv: 0.632,
    debtService: 440_400,
    trailingNoi: 607_752,
    status: 'on-track',
  },
  {
    id: COVENANT_REPORT_IDS.q2_2027,
    period: 'Q2 2027',
    reportedAt: '2027-07-15T10:00:00Z',
    dscr: 1.42,
    ltv: 0.618,
    debtService: 440_400,
    trailingNoi: 625_368,
    status: 'on-track',
  },
  {
    id: COVENANT_REPORT_IDS.q3_2027,
    period: 'Q3 2027',
    reportedAt: '2027-10-15T10:00:00Z',
    dscr: 1.45,
    ltv: 0.604,
    debtService: 440_400,
    trailingNoi: 638_580,
    status: 'on-track',
  },
];

// ── Past distributions (Q1–Q4 2028) ──────────────────────────────────────────
// 5 LPs in the deal; per-LP distribution shown for 4 quarters of 2028.
// Total equity raise: $2.5M. Preferred return 6% = $150K/year = $37.5K/quarter.
// After preferred, operating distributions from NOI above debt service + reserve.
const distributions: Distribution[] = [
  {
    id: DISTRIBUTION_IDS.q1_2028,
    period: 'Q1 2028',
    distributionDate: '2028-04-01T09:00:00Z',
    amountPerLp: 15_000,
    totalAmount: 75_000,
    status: 'paid',
    notes: 'Q1 2028 preferred return distribution (6% annualized)',
  },
  {
    id: DISTRIBUTION_IDS.q2_2028,
    period: 'Q2 2028',
    distributionDate: '2028-07-01T09:00:00Z',
    amountPerLp: 15_000,
    totalAmount: 75_000,
    status: 'paid',
    notes: 'Q2 2028 preferred return distribution',
  },
  {
    id: DISTRIBUTION_IDS.q3_2028,
    period: 'Q3 2028',
    distributionDate: '2028-10-01T09:00:00Z',
    amountPerLp: 15_000,
    totalAmount: 75_000,
    status: 'paid',
    notes: 'Q3 2028 preferred return distribution',
  },
  {
    id: DISTRIBUTION_IDS.q4_2028,
    period: 'Q4 2028',
    distributionDate: '2028-12-31T09:00:00Z',
    amountPerLp: 15_000,
    totalAmount: 75_000,
    status: 'paid',
    notes: 'Q4 2028 preferred return distribution',
  },
];

// ── Asset management block ────────────────────────────────────────────────────
const assetManagement: AssetManagementData = {
  noiRecords,
  covenantReports,
  exitStrategy: {
    selectedStrategy: 'sale',
    targetExitDate: '2030-12-31T23:59:00Z',   // Q4 2030
    exitCapRate: 0.045,
    projectedExitPrice: 13_500_000,             // canonical: $608K Y5 NOI / 4.5% = $13.5M
    notes: 'Sale at stabilized value. Exit assumed Dec 2030 (Year 5 hold). Aligns with SDA base case.',
  },
  distributions,
};

// ── Sourcing / IOI / LOI fixture data ────────────────────────────────────────
// Timeline: Sept 2025 sourcing → Oct 2025 IOI → Oct 22, 2025 LOI signed

const iois: Ioi[] = [
  {
    id: IOI_IDS.ioi1,
    submittedDate: '2025-10-08T14:00:00Z',
    submittedBy: 'Westbridge Capital Partners LLC',
    submittedByPartyId: PARTY_IDS.sponsorDelgado,
    priceIndicated: 9_600_000,
    status: 'rejected',
    sellerResponse: 'Seller countered — asking price firm at $10.2M. Willing to offer minor seller credit for deferred maintenance.',
    responseDate: '2025-10-10T10:00:00Z',
    notes: 'Initial IOI based on OM financials. Contingent on Phase 1 ESA, financing, and 30-day inspection period.',
    contingencies: [
      { type: 'Phase 1 ESA', description: 'Environmental site assessment clearance' },
      { type: 'Financing', description: 'Subject to lender commitment at acceptable terms' },
      { type: 'Inspection', description: '30-day inspection period' },
    ],
  },
  {
    id: IOI_IDS.ioi2,
    submittedDate: '2025-10-14T09:30:00Z',
    submittedBy: 'Westbridge Capital Partners LLC',
    submittedByPartyId: PARTY_IDS.sponsorDelgado,
    priceIndicated: 9_800_000,
    status: 'replaced-by-loi',
    sellerResponse: 'Seller accepted in principle at $10M. Agreed to proceed to LOI negotiation.',
    responseDate: '2025-10-17T11:00:00Z',
    notes: 'Revised IOI after preliminary underwriting confirmed value-add potential. Buyer increased offer based on T-12 operating data provided by broker.',
    contingencies: [
      { type: 'Financing', description: 'Subject to lender commitment at 4.75% or better' },
      { type: 'Phase 1 ESA', description: 'Phase 1 environmental clearance — Phase 2 if required' },
      { type: 'Inspection', description: '45-day inspection period' },
      { type: 'Appraisal', description: 'Lender-ordered appraisal at or above purchase price' },
    ],
  },
];

const loi: Loi = {
  status: 'signed',
  signedDate: '2025-10-22T16:00:00Z',
  expirationDate: '2025-11-05T23:59:00Z',
  purchasePrice: 10_000_000,
  contingencies: [
    {
      type: 'Financing',
      description: 'Financing contingency — 45 days from LOI execution for lender commitment',
      daysToRemove: 45,
      status: 'satisfied',
      isLegalTerm: false,
      isFinancingTerm: true,
    },
    {
      type: 'Phase 1 ESA',
      description: 'Phase 1 Environmental Site Assessment clearance required; Phase 2 if Phase 1 identifies RECs',
      daysToRemove: 30,
      status: 'satisfied',
      isLegalTerm: true,
      isFinancingTerm: false,
    },
    {
      type: 'Inspection',
      description: 'Physical inspection of all 60 units and common areas — 45 days',
      daysToRemove: 45,
      status: 'satisfied',
      isLegalTerm: false,
      isFinancingTerm: false,
    },
    {
      type: 'Appraisal',
      description: 'Lender-ordered third-party appraisal — must support purchase price',
      daysToRemove: 45,
      status: 'satisfied',
      isLegalTerm: false,
      isFinancingTerm: true,
    },
    {
      type: 'Underwriting',
      description: 'Sponsor internal underwriting confirming deal economics',
      daysToRemove: 14,
      status: 'satisfied',
      isLegalTerm: false,
      isFinancingTerm: false,
    },
  ],
  emd: 250_000,
  emdStatus: 'applied-to-purchase',
  closingDateTarget: '2025-11-28T14:00:00Z',
  sellerCarryback: 0,
  assumptions: 'Buyer to assume no existing debt. Property delivered vacant in 4 units; 56 units tenant-occupied per current rent roll. Seller warrants all leases are month-to-month or expire no later than Jan 31, 2026.',
  versions: [
    {
      versionNumber: 1,
      date: '2025-10-18T10:00:00Z',
      fromParty: 'Westbridge Capital Partners LLC (Buyer)',
      summary: 'Initial LOI — $9.95M purchase price, 60-day closing, $200K EMD',
      purchasePrice: 9_950_000,
    },
    {
      versionNumber: 2,
      date: '2025-10-20T14:00:00Z',
      fromParty: 'Seller (via Broker Castellano)',
      summary: 'Seller counter — $10M firm, 37-day closing, $250K EMD required',
      purchasePrice: 10_000_000,
    },
    {
      versionNumber: 3,
      date: '2025-10-22T09:00:00Z',
      fromParty: 'Westbridge Capital Partners LLC (Buyer)',
      summary: 'Buyer accepted $10M / 37-day close / $250K EMD. Signed via DocuSign.',
      purchasePrice: 10_000_000,
    },
  ],
  negotiationTrack: [
    {
      party: 'Buyer (Westbridge Capital)',
      date: '2025-10-18T10:00:00Z',
      action: 'submitted',
      note: 'LOI v1 submitted — $9.95M, 60-day close, $200K EMD',
    },
    {
      party: 'Seller (via Marcus & Millichap)',
      date: '2025-10-20T14:00:00Z',
      action: 'countered',
      note: 'Counter at $10M firm; close in 37 days; $250K EMD hard at LOI',
    },
    {
      party: 'Buyer (Westbridge Capital)',
      date: '2025-10-22T09:00:00Z',
      action: 'accepted',
      note: 'Accepted all counter terms. LOI executed via DocuSign.',
    },
  ],
};

// ── Closing fixture data ───────────────────────────────────────────────────────
// Bridgewater Flats: target close Nov 28, 2025 (28 days from Nov 1)

const closingChecklist: ClosingChecklistItem[] = [
  {
    id: CLOSING_CHECKLIST_IDS.psaSignature,
    itemNumber: 1,
    name: 'PSA Signature (Sponsor + Seller)',
    ownerRole: 'sponsor',
    category: 'legal',
    status: 'done',
    dueDate: '2025-10-22T23:59:00Z',
    notes: 'Executed via DocuSign on Oct 22, 2025. $250K earnest money wired.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.titleCommitmentReview,
    itemNumber: 2,
    name: 'Title Commitment Review',
    ownerRole: 'attorney',
    category: 'title',
    status: 'in-progress',
    dueDate: '2025-11-18T23:59:00Z',
    notes: 'First American issued commitment. Attorney reviewing Schedule B exceptions. Exception 14 (utility easement) pending resolution.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.surveyAcceptance,
    itemNumber: 3,
    name: 'Survey Acceptance',
    ownerRole: 'attorney',
    category: 'title',
    status: 'in-progress',
    dueDate: '2025-11-20T23:59:00Z',
    notes: 'ALTA survey completed. Encroachment on eastern lot line — attorney reviewing whether seller must cure.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.finalWalkthrough,
    itemNumber: 4,
    name: 'Final Walkthrough',
    ownerRole: 'sponsor',
    category: 'broker',
    status: 'not-started',
    dueDate: '2025-11-26T23:59:00Z',
    notes: 'Scheduled 2 days before closing. Broker Castellano to coordinate access.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.lenderCommitmentConfirm,
    itemNumber: 5,
    name: 'Lender Commitment Confirmation',
    ownerRole: 'lender',
    category: 'lender',
    status: 'blocked',
    dueDate: '2025-11-18T23:59:00Z',
    notes: 'Blocked on Phase II environmental clearance. Berkadia will not issue commitment until Phase II final report received.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.appraisalReceived,
    itemNumber: 6,
    name: 'Appraisal Received and Acceptable',
    ownerRole: 'lender',
    category: 'lender',
    status: 'done',
    dueDate: '2025-11-12T23:59:00Z',
    notes: 'Berkadia appraisal at $10.2M as-is. Accepted. LTV 63.7% — below 65% covenant.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.insuranceBinder,
    itemNumber: 7,
    name: 'Insurance Binder',
    ownerRole: 'lender',
    category: 'lender',
    status: 'not-started',
    dueDate: '2025-11-22T23:59:00Z',
    notes: 'Sponsor must deliver ALTA policy binder naming Berkadia as additional insured 5 days before closing.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.loanDocsPrepared,
    itemNumber: 8,
    name: 'Loan Documents Prepared',
    ownerRole: 'lender',
    category: 'lender',
    status: 'not-started',
    dueDate: '2025-11-24T23:59:00Z',
    notes: 'Berkadia counsel to prepare note, deed of trust, loan agreement. Delivery expected 3 business days before closing.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.closingStatementPrepared,
    itemNumber: 9,
    name: 'Closing Statement Prepared (HUD-1 / ALTA)',
    ownerRole: 'title',
    category: 'title',
    status: 'not-started',
    dueDate: '2025-11-25T23:59:00Z',
    notes: 'First American Title to prepare final closing statement reflecting all pro-rations and credits.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.wireInstructionsConfirmed,
    itemNumber: 10,
    name: 'Wire Transfer Instructions Confirmed',
    ownerRole: 'title',
    category: 'title',
    status: 'not-started',
    dueDate: '2025-11-25T23:59:00Z',
    notes: 'Sponsor equity wire to Westbridge Capital Escrow. Lender funds wire from Berkadia. Instructions must be confirmed in writing.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.deedPrepared,
    itemNumber: 11,
    name: 'Deed Prepared',
    ownerRole: 'attorney',
    category: 'legal',
    status: 'not-started',
    dueDate: '2025-11-24T23:59:00Z',
    notes: 'Crowe & Dunlevy to prepare warranty deed conveying property to Westbridge Capital Partners LLC.',
  },
  {
    id: CLOSING_CHECKLIST_IDS.recordingInstructionsReady,
    itemNumber: 12,
    name: 'Recording Instructions Ready',
    ownerRole: 'title',
    category: 'title',
    status: 'not-started',
    dueDate: '2025-11-25T23:59:00Z',
    notes: 'First American to prepare filing package for Oklahoma County Clerk. Target recording within 5 business days of closing.',
  },
];

const lenderConditions: LenderCondition[] = [
  {
    id: LENDER_CONDITION_IDS.titlePolicy,
    conditionNumber: 1,
    description: 'Title policy issued and acceptable to lender (ALTA Form)',
    status: 'outstanding',
    waived: false,
  },
  {
    id: LENDER_CONDITION_IDS.surveyAcceptable,
    conditionNumber: 2,
    description: 'ALTA/NSPS survey acceptable to lender — encroachment resolved or insured over',
    status: 'outstanding',
    waived: false,
  },
  {
    id: LENDER_CONDITION_IDS.appraisalAcceptable,
    conditionNumber: 3,
    description: 'Third-party appraisal acceptable ($10.2M as-is; LTV must be <= 65%)',
    status: 'satisfied',
    evidence: 'Berkadia appraisal dated Nov 12, 2025. As-is value $10.2M. LTV = 63.7%. Accepted.',
    waived: false,
  },
  {
    id: LENDER_CONDITION_IDS.altaInsuranceBinder,
    conditionNumber: 4,
    description: 'ALTA extended coverage insurance binder received and acceptable',
    status: 'outstanding',
    waived: false,
  },
  {
    id: LENDER_CONDITION_IDS.loanDocsSigned,
    conditionNumber: 5,
    description: 'Loan documents prepared and signed by borrower at closing',
    status: 'outstanding',
    waived: false,
  },
  {
    id: LENDER_CONDITION_IDS.closingDisclosure,
    conditionNumber: 6,
    description: 'Closing Disclosure (CD) reviewed and acknowledged by borrower 3 days prior',
    status: 'outstanding',
    waived: false,
  },
  {
    id: LENDER_CONDITION_IDS.finalWalkthroughOk,
    conditionNumber: 7,
    description: 'Final walkthrough completed with no material property condition changes',
    status: 'outstanding',
    waived: false,
  },
  {
    id: LENDER_CONDITION_IDS.noMaterialAdverseChange,
    conditionNumber: 8,
    description: 'No material adverse change in property condition, tenancy, or financial performance since appraisal',
    status: 'satisfied',
    evidence: 'Oct–Nov 2025 rent roll confirms 94% occupancy. No tenant defaults. No property damage.',
    waived: false,
  },
];

const titleCommitment: TitleCommitment = {
  issuedDate: '2025-10-18T00:00:00Z',
  status: 'exceptions-pending',
  exceptions: [
    {
      id: TITLE_EXCEPTION_IDS.priorMortgageLien,
      description: 'Existing mortgage lien from prior owner (to be paid off and released at closing from seller proceeds)',
      resolvedStatus: 'approved-attorney',
    },
    {
      id: TITLE_EXCEPTION_IDS.utilityEasement,
      description: 'Utility easement (4-ft strip, eastern lot line) — overlaps parking canopy building C. Seller must cure or buyer accepts encroachment.',
      resolvedStatus: 'unresolved',
    },
    {
      id: TITLE_EXCEPTION_IDS.hoaLien,
      description: 'HOA assessment lien — verified not applicable to commercial multifamily property; waived by title.',
      resolvedStatus: 'waived',
    },
  ],
};

const recordingStatus: RecordingStatus = {
  targetRecordingDate: '2025-12-03T23:59:00Z',
  milestones: [
    {
      id: RECORDING_MILESTONE_IDS.deedPrepared,
      key: 'deed-prepared',
      label: 'Deed Prepared',
      ownerRole: 'attorney',
      status: 'pending',
    },
    {
      id: RECORDING_MILESTONE_IDS.deedSigned,
      key: 'deed-signed',
      label: 'Deed Signed at Closing',
      ownerRole: 'sponsor',
      status: 'pending',
    },
    {
      id: RECORDING_MILESTONE_IDS.recInstructions,
      key: 'recording-instructions',
      label: 'Recording Instructions Finalized',
      ownerRole: 'title',
      status: 'pending',
    },
    {
      id: RECORDING_MILESTONE_IDS.deedSubmitted,
      key: 'deed-submitted',
      label: 'Deed Submitted to County Recorder',
      ownerRole: 'title',
      status: 'pending',
    },
    {
      id: RECORDING_MILESTONE_IDS.recordingPending,
      key: 'recording-pending',
      label: 'Recording Pending (County Processing)',
      ownerRole: 'title',
      status: 'pending',
    },
    {
      id: RECORDING_MILESTONE_IDS.recordingComplete,
      key: 'recording-complete',
      label: 'Recording Completed — Deed Recorded',
      ownerRole: 'title',
      status: 'pending',
    },
  ],
};

// ── The Fixture ───────────────────────────────────────────────────────────────
export const bridgewaterFlats: Deal = {
  id: DEAL_ID,
  name: 'Bridgewater Flats',
  status: 'live',
  currentStage: 'dd',
  acquisitionPrice: 10_000_000,     // $10M — canonical-deal.md
  targetEquityRaise: 2_500_000,     // $2.5M common equity raise

  property: {
    id: PROPERTY_ID,
    name: 'Bridgewater Flats',
    addressLine1: '4820 Bridgewater Crossing Blvd',
    city: 'Oklahoma City',
    state: 'OK',
    postalCode: '73179',
    market: 'Oklahoma City, OK',
    submarket: 'Southwest OKC / Moore corridor',
    propertyType: 'multifamily',
    units: 60,
    yearBuilt: 1994,
    condition: 'fair',
    currentAvgRent: 875,            // $875/unit/month — canonical
    marketAvgRent: 1052,            // blended market avg — canonical
    occupancyPct: 0.94,             // 94% occupied — canonical
    // ── Sourcing-stage enrichments ──
    currentNoi: 500_000,            // T-12 NOI — canonical
    askingPrice: 10_200_000,        // Seller's original ask (broker OM)
    rentRoll: [
      {
        unitType: 'Studio',
        count: 8,
        occupiedCount: 8,
        avgRent: 695,
        marketRent: 825,
        leaseExpiryNote: 'All month-to-month',
      },
      {
        unitType: '1BR/1BA',
        count: 28,
        occupiedCount: 26,
        avgRent: 875,
        marketRent: 1_025,
        leaseExpiryNote: 'Leases expire Jan–Mar 2026',
      },
      {
        unitType: '2BR/2BA',
        count: 20,
        occupiedCount: 19,
        avgRent: 1_050,
        marketRent: 1_250,
        leaseExpiryNote: 'Leases expire Feb–Apr 2026',
      },
      {
        unitType: '3BR/2BA',
        count: 4,
        occupiedCount: 3,
        avgRent: 1_275,
        marketRent: 1_475,
        leaseExpiryNote: 'Leases expire Mar 2026',
      },
    ],
    photos: [
      '/mock-photos/bridgewater-exterior-1.jpg',
      '/mock-photos/bridgewater-exterior-2.jpg',
      '/mock-photos/bridgewater-pool.jpg',
      '/mock-photos/bridgewater-unit-1br.jpg',
      '/mock-photos/bridgewater-common.jpg',
    ],
    marketContext: {
      submarket: 'Southwest OKC / Moore corridor',
      recentComps: [
        {
          name: 'Moore Station Apartments (64 units)',
          salePrice: 9_600_000,
          capRate: 0.052,
          saleDate: 'Jun 2025',
        },
        {
          name: 'Crossroads at Westfield (72 units)',
          salePrice: 11_500_000,
          capRate: 0.049,
          saleDate: 'Aug 2025',
        },
        {
          name: 'Prairie Ridge Communities (48 units)',
          salePrice: 7_200_000,
          capRate: 0.055,
          saleDate: 'Apr 2025',
        },
      ],
      demographicNotes: 'OKC metro population grew 2.3% YoY (2024). Moore sub-market benefits from proximity to Tinker Air Force Base and OU Health Campus. Median household income $58K.',
      employmentNote: 'Top employers: Tinker AFB (23K jobs), OU Medical Center (8K), State of Oklahoma. Unemployment 3.4% — below national avg.',
    },
    valueAddDescription: 'In-place rents at $875/mo are 17% below market ($1,052/mo blended). Value-add thesis: unit renovations ($8K–$12K/unit) to achieve 10%+ rent bumps on lease renewals. 4 recently renovated vacant units already achieving $1,025–$1,100. Value-add capex funded from post-close operations — not included in initial equity raise. Stabilized NOI projects to $608K (Y3) at 95% occupancy.',
  },

  parties: [
    {
      id: PARTY_IDS.sponsorDelgado,
      role: 'sponsor',
      personName: 'Marcus Delgado',
      firmName: 'Westbridge Capital Partners LLC',
      email: 'mdelgado@westbridgecapital.com',
      phone: '405-555-0101',
      isCoSponsor: false,
      gpEquitySharePct: 0.70,
    },
    {
      id: PARTY_IDS.coSponsorHolt,
      role: 'sponsor',
      personName: 'Jennifer Holt',
      firmName: 'Ironbridge Realty Group LLC',
      email: 'jholt@ironbridgerealty.com',
      phone: '405-555-0102',
      isCoSponsor: true,
      gpEquitySharePct: 0.30,
    },
    {
      id: PARTY_IDS.brokerCastellano,
      role: 'broker',
      personName: 'Ryan Castellano',
      firmName: 'Marcus & Millichap — Oklahoma City',
      email: 'ryan.castellano@marcusmillichap.com',
      phone: '405-555-0103',
      isCoSponsor: false,
    },
    {
      id: PARTY_IDS.lenderOkafor,
      role: 'lender',
      personName: 'Sarah Okafor',
      firmName: 'Berkadia Commercial Mortgage',
      email: 'sokafor@berkadia.com',
      phone: '405-555-0104',
      isCoSponsor: false,
    },
    {
      id: PARTY_IDS.attorneyNkemdirim,
      role: 'attorney',
      personName: 'David Nkemdirim',
      firmName: 'Crowe & Dunlevy P.C.',
      email: 'dnkemdirim@crowedunlevy.com',
      phone: '405-555-0105',
      isCoSponsor: false,
    },
    {
      id: PARTY_IDS.titleWeston,
      role: 'title',
      personName: 'Patricia Weston',
      firmName: 'First American Title Insurance Company',
      email: 'pweston@firstam.com',
      phone: '405-555-0106',
      isCoSponsor: false,
    },
    // LPs
    {
      id: PARTY_IDS.lpSunrise,
      role: 'lp',
      personName: 'Sarah Chen (contact)',
      firmName: 'Sunrise Capital Partners',
      email: 'sarah.chen@sunrisecapital.com',
      isCoSponsor: false,
    },
    {
      id: PARTY_IDS.lpChen,
      role: 'lp',
      personName: 'David Chen',
      firmName: 'Chen Family Office',
      email: 'david.chen@chenfamilyoffice.com',
      isCoSponsor: false,
    },
    {
      id: PARTY_IDS.lpHarrington,
      role: 'lp',
      personName: 'Robert Harrington',
      firmName: 'Harrington Ventures LLC',
      email: 'rharrington@harringtonventures.com',
      isCoSponsor: false,
    },
    {
      id: PARTY_IDS.lpPatel,
      role: 'lp',
      personName: 'Raj Patel',
      firmName: 'Patel & Mehta Investments',
      email: 'rpatel@patelmehta.com',
      isCoSponsor: false,
    },
    {
      id: PARTY_IDS.lpRidgemont,
      role: 'lp',
      personName: 'James Whitfield',
      firmName: 'Ridgemont Capital LLC',
      email: 'jwhitfield@ridgemontcapital.com',
      isCoSponsor: false,
    },
  ],

  // ── Documents (13 DD-stage documents) ────────────────────────────────────
  documents: [
    // — Inspection (4) —
    // Visibility: sponsor sees all; attorney sees roof+hvac only (structural risk items);
    // broker/lender/title do not receive inspection reports in DD (internal only).
    {
      id: DOC_IDS.roofStructural,
      dealId: DEAL_ID,
      category: 'inspection',
      stage: 'dd',
      title: 'Roof & Structural Inspection Report',
      visibility: ['sponsor', 'attorney'],
      aiSummary: 'Roof is at end-of-life (26 years old). Inspector estimates replacement cost at $180K. Structural framing is sound; no material deficiencies found. Seller has agreed to credit negotiation.',
      hasRisk: true,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-10-28T14:00:00Z',
        uploadedByPartyId: PARTY_IDS.sponsorDelgado,
        filename: 'bridgewater-roof-structural-report.pdf',
        sizeBytes: 2_450_000,
        isSigned: false,
      }],
    },
    {
      id: DOC_IDS.hvacMechanical,
      dealId: DEAL_ID,
      category: 'inspection',
      stage: 'dd',
      title: 'HVAC & Mechanical Systems Report',
      visibility: ['sponsor', 'attorney'],
      aiSummary: '8 of 60 units have inoperable HVAC equipment. Systems in remaining 52 units are functional but aging (avg 12 years). Re-inspection required after seller remediation to confirm credit scope.',
      hasRisk: true,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-10-29T10:30:00Z',
        uploadedByPartyId: PARTY_IDS.sponsorDelgado,
        filename: 'bridgewater-hvac-mechanical-report.pdf',
        sizeBytes: 1_820_000,
        isSigned: false,
      }],
    },
    {
      id: DOC_IDS.plumbing,
      dealId: DEAL_ID,
      category: 'inspection',
      stage: 'dd',
      title: 'Plumbing & Drainage Inspection',
      visibility: ['sponsor'],
      aiSummary: 'Plumbing in good condition. No leaks or drainage failures found. All units pass pressure test. Main line camera inspection shows minor root intrusion at building C perimeter — low priority.',
      hasRisk: false,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-10-30T09:15:00Z',
        uploadedByPartyId: PARTY_IDS.sponsorDelgado,
        filename: 'bridgewater-plumbing-report.pdf',
        sizeBytes: 980_000,
        isSigned: false,
      }],
    },
    {
      id: DOC_IDS.electricalPanel,
      dealId: DEAL_ID,
      category: 'inspection',
      stage: 'dd',
      title: 'Electrical Panel & Systems Report',
      visibility: ['sponsor'],
      aiSummary: 'Main service panel upgraded in 2018. All unit panels meet code. No Federal Pacific or Zinsco panels found. Minor GFCIs needed in 4 bathrooms — estimated $800 cost-to-cure.',
      hasRisk: false,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-10-30T11:00:00Z',
        uploadedByPartyId: PARTY_IDS.sponsorDelgado,
        filename: 'bridgewater-electrical-report.pdf',
        sizeBytes: 1_100_000,
        isSigned: false,
      }],
    },
    // — Environmental (2) —
    {
      id: DOC_IDS.phaseI,
      dealId: DEAL_ID,
      category: 'phase-i-environmental',
      stage: 'dd',
      title: 'Phase I Environmental Site Assessment',
      visibility: ['sponsor', 'broker', 'lender', 'attorney', 'title'],
      aiSummary: 'Phase I identifies one Recognized Environmental Condition (REC) — potential petroleum hydrocarbon impact near the eastern drainage easement from a historical dry-cleaning tenant (pre-1985). Phase II sampling is recommended and underway.',
      hasRisk: true,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-11-01T08:00:00Z',
        uploadedByPartyId: PARTY_IDS.sponsorDelgado,
        filename: 'bridgewater-phase-i-esa.pdf',
        sizeBytes: 4_200_000,
        isSigned: false,
      }],
    },
    {
      id: DOC_IDS.phaseII,
      dealId: DEAL_ID,
      category: 'phase-ii-environmental',
      stage: 'dd',
      title: 'Phase II Environmental Report (Pending)',
      visibility: ['sponsor', 'lender'],
      aiSummary: 'DRAFT — soil sampling underway. 6 of 12 sample results received; no exceedances detected in completed borings. Eastern easement samples (B7–B12) pending lab analysis. Final report expected Nov 27.',
      hasRisk: true,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-11-10T00:00:00Z',
        uploadedByPartyId: PARTY_IDS.sponsorDelgado,
        filename: 'bridgewater-phase-ii-draft.pdf',
        sizeBytes: 512_000,
        isSigned: false,
      }],
    },
    // — Financial (2) —
    {
      id: DOC_IDS.t12Operating,
      dealId: DEAL_ID,
      category: 't12',
      stage: 'dd',
      title: 'T-12 Operating Statement (2025)',
      visibility: ['sponsor', 'broker', 'lender', 'attorney'],
      aiSummary: 'Trailing 12-month NOI is $500,000 on $875/unit/month average rent across 60 units at 94% occupancy. Operating expenses are 42% of EGI. Reconciled v2 corrects a $9K double-count in maintenance line from the broker-provided v1.',
      hasRisk: false,
      versions: [
        {
          versionNumber: 1,
          uploadedAt: '2025-10-23T09:00:00Z',
          uploadedByPartyId: PARTY_IDS.brokerCastellano,
          filename: 'bridgewater-t12-oct-2025.pdf',
          sizeBytes: 890_000,
          isSigned: false,
        },
        {
          versionNumber: 2,
          uploadedAt: '2025-11-08T14:30:00Z',
          uploadedByPartyId: PARTY_IDS.sponsorDelgado,
          filename: 'bridgewater-t12-oct-2025-v2-reconciled.pdf',
          sizeBytes: 910_000,
          isSigned: false,
        },
      ],
    },
    {
      id: DOC_IDS.rentRoll,
      dealId: DEAL_ID,
      category: 'rent-roll',
      stage: 'dd',
      title: 'Current Rent Roll (60 units)',
      visibility: ['sponsor', 'broker', 'lender'],
      aiSummary: '60 units; 56 occupied (94%). Average in-place rent is $875/month vs. $1,052 market average — 17% upside on stabilization. 4 vacant units were recently renovated. No month-to-month leases exceed 10% of portfolio.',
      hasRisk: false,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-10-23T09:05:00Z',
        uploadedByPartyId: PARTY_IDS.brokerCastellano,
        filename: 'bridgewater-rent-roll-oct-2025.xlsx',
        sizeBytes: 145_000,
        isSigned: false,
      }],
    },
    // — PSA / Legal (2) —
    {
      id: DOC_IDS.psaV1,
      dealId: DEAL_ID,
      category: 'psa',
      stage: 'dd',
      title: 'Purchase and Sale Agreement v1',
      visibility: ['sponsor', 'broker', 'attorney', 'title'],
      aiSummary: 'Executed PSA at $10,000,000 purchase price. 45-day DD period (expires Nov 30). Standard earnest money $250,000 — hard at signing. Environmental contingency and financing contingency included. Signed via DocuSign.',
      hasRisk: false,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-10-22T16:00:00Z',
        uploadedByPartyId: PARTY_IDS.attorneyNkemdirim,
        filename: 'bridgewater-psa-v1-executed.pdf',
        sizeBytes: 1_650_000,
        isSigned: true,
        signedAt: '2025-10-22T16:00:00Z',
        signatureProvider: 'docusign',
      }],
    },
    {
      id: DOC_IDS.psaV2Redline,
      dealId: DEAL_ID,
      category: 'psa-redline',
      stage: 'dd',
      title: 'PSA v2 Redline — Environmental Contingency Amendment',
      visibility: ['sponsor', 'broker', 'attorney'],
      aiSummary: 'Amendment extends the environmental DD contingency by 10 days (to Dec 10) to accommodate Phase II report delay. Seller has agreed in principle; both parties counsel must countersign. Awaiting Crowe & Dunlevy final draft.',
      hasRisk: false,
      versions: [{
        versionNumber: 2,
        uploadedAt: '2025-11-05T11:30:00Z',
        uploadedByPartyId: PARTY_IDS.attorneyNkemdirim,
        filename: 'bridgewater-psa-v2-redline-env-contingency.pdf',
        sizeBytes: 2_100_000,
        isSigned: false,
      }],
    },
    // — Lender (1) —
    {
      id: DOC_IDS.lenderTermSheet,
      dealId: DEAL_ID,
      category: 'lender-term-sheet',
      stage: 'dd',
      title: 'Berkadia Term Sheet — $6.5M Senior Loan',
      visibility: ['sponsor'],
      aiSummary: 'Berkadia senior loan: $6.5M at 4.75% fixed / 25yr amortization / 5yr term. LTV 65%. DSCR covenant 1.25x minimum at stabilization. Rate locked subject to Phase II environmental clearance. Commitment expected Nov 18.',
      hasRisk: false,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-11-05T09:00:00Z',
        uploadedByPartyId: PARTY_IDS.lenderOkafor,
        filename: 'berkadia-bridgewater-term-sheet-v1.pdf',
        sizeBytes: 780_000,
        isSigned: false,
      }],
    },
    // — Survey (1) —
    {
      id: DOC_IDS.propertySurvey,
      dealId: DEAL_ID,
      category: 'survey',
      stage: 'dd',
      title: 'ALTA/NSPS Land Title Survey',
      visibility: ['sponsor', 'broker', 'lender', 'attorney', 'title'],
      aiSummary: 'ALTA survey confirms 3.2-acre site. One encroachment identified: a 4-ft utility easement on the eastern lot line overlaps with the building C parking canopy. Attorney reviewing whether seller must cure or buyer accepts.',
      hasRisk: true,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-11-03T10:00:00Z',
        uploadedByPartyId: PARTY_IDS.sponsorDelgado,
        filename: 'bridgewater-alta-survey.pdf',
        sizeBytes: 3_800_000,
        isSigned: false,
      }],
    },
    // — Appraisal (1) —
    {
      id: DOC_IDS.appraisal,
      dealId: DEAL_ID,
      category: 'appraisal',
      stage: 'dd',
      title: 'Third-Party Appraisal (Berkadia-Ordered)',
      visibility: ['sponsor', 'lender', 'attorney'],
      aiSummary: 'Berkadia-ordered appraisal values the property at $10,200,000 as-is — 2% above purchase price, confirming no over-purchase. Stabilized value at $13.5M aligns with Sponsor SDA exit assumptions at 4.5% cap rate.',
      hasRisk: false,
      versions: [{
        versionNumber: 1,
        uploadedAt: '2025-11-12T14:00:00Z',
        uploadedByPartyId: PARTY_IDS.lenderOkafor,
        filename: 'bridgewater-appraisal-nov-2025.pdf',
        sizeBytes: 5_100_000,
        isSigned: false,
      }],
    },
  ],

  // ── Tasks / Blocking Items ────────────────────────────────────────────────
  tasks: [
    {
      id: TASK_IDS.phaseIIEnv,
      dealId: DEAL_ID,
      stage: 'dd',
      title: 'Phase II Environmental Report — Final Delivery',
      description: 'Phase I flagged a recognized environmental condition (REC) near the eastern drainage easement. Phase II soil sampling is underway; final report required before lender green-lights.',
      assigneeRole: 'sponsor',
      assigneePartyId: PARTY_IDS.sponsorDelgado,
      status: 'in-progress',
      dueDate: '2025-11-27T23:59:00Z',
      visibility: ['sponsor', 'broker', 'lender', 'attorney'],
      outputDocumentIds: [DOC_IDS.phaseII],
    },
    {
      id: TASK_IDS.hvacReInspect,
      dealId: DEAL_ID,
      stage: 'dd',
      title: 'HVAC Re-Inspection — 8 Failed Units',
      description: 'Initial HVAC inspection flagged 8 units with inoperable equipment. Seller has agreed to credit; second-pass inspection needed to verify repair/replacement scope for credit negotiation.',
      assigneeRole: 'sponsor',
      assigneePartyId: PARTY_IDS.sponsorDelgado,
      status: 'todo',
      dueDate: '2025-11-19T23:59:00Z',
      visibility: ['sponsor', 'broker', 'lender'],
      outputDocumentIds: [],
    },
    {
      id: TASK_IDS.titleCommitment,
      dealId: DEAL_ID,
      stage: 'dd',
      title: 'Title Commitment — Exception Review',
      description: 'First American issued commitment; attorney reviewing Schedule B exceptions. Exception 14 (utility easement overlap) requires seller to cure or Sponsor to accept.',
      assigneeRole: 'attorney',
      assigneePartyId: PARTY_IDS.attorneyNkemdirim,
      status: 'in-progress',
      dueDate: '2025-11-18T23:59:00Z',
      visibility: ['sponsor', 'attorney', 'title'],
      outputDocumentIds: [],
    },
    {
      id: TASK_IDS.loanCommitment,
      dealId: DEAL_ID,
      stage: 'dd',
      title: 'Final Loan Commitment — Berkadia',
      description: 'Term sheet executed. Berkadia underwriting in progress. Commitment expected by 11/18. Blocked on Phase II environmental clearance.',
      assigneeRole: 'lender',
      assigneePartyId: PARTY_IDS.lenderOkafor,
      status: 'blocked',
      dueDate: '2025-11-18T23:59:00Z',
      visibility: ['sponsor', 'lender', 'attorney'],
      outputDocumentIds: [],
    },
    {
      id: TASK_IDS.psaAmendment,
      dealId: DEAL_ID,
      stage: 'dd',
      title: 'PSA Amendment — Environmental Contingency Language',
      description: 'Attorney drafting amendment to extend DD contingency by 10 days to accommodate Phase II delay. Both counsel must sign.',
      assigneeRole: 'attorney',
      assigneePartyId: PARTY_IDS.attorneyNkemdirim,
      status: 'todo',
      dueDate: '2025-11-15T23:59:00Z',
      visibility: ['sponsor', 'broker', 'attorney'],
      outputDocumentIds: [DOC_IDS.psaV2Redline],
    },
    {
      id: TASK_IDS.lpKycSunrise,
      dealId: DEAL_ID,
      stage: 'dd',
      title: 'KYC — Sunrise Capital Partners',
      description: 'Sunrise Capital has executed subscription agreement; KYC package submitted to third-party provider. Awaiting passing status before capital call.',
      assigneeRole: 'sponsor',
      assigneePartyId: PARTY_IDS.sponsorDelgado,
      status: 'in-progress',
      dueDate: '2025-11-21T23:59:00Z',
      visibility: ['sponsor'],
      outputDocumentIds: [],
    },
  ],

  // ── Capital Commitments ───────────────────────────────────────────────────
  capitalCommitments: [
    {
      id: 'cc000001-0000-4000-8000-000000000001',
      dealId: DEAL_ID,
      lpPartyId: PARTY_IDS.lpSunrise,
      committedAmount: 800_000,
      status: 'funded',
      kycStatus: 'passed',
      pitchedAt: '2025-11-04T14:00:00Z',
      softCircledAt: '2025-11-06T10:00:00Z',
      hardCommittedAt: '2025-11-10T09:00:00Z',
      subscriptionSignedAt: '2025-11-12T16:00:00Z',
      fundedAt: '2025-11-20T09:00:00Z',
      capitalCalls: [],
      distributions: [],
      k1DocumentIds: [],
    },
    {
      id: 'cc000001-0000-4000-8000-000000000002',
      dealId: DEAL_ID,
      lpPartyId: PARTY_IDS.lpChen,
      committedAmount: 750_000,
      status: 'soft-circle',
      kycStatus: 'todo',
      pitchedAt: '2025-11-04T15:00:00Z',
      softCircledAt: '2025-11-09T11:00:00Z',
      capitalCalls: [],
      distributions: [],
      k1DocumentIds: [],
    },
    {
      id: 'cc000001-0000-4000-8000-000000000003',
      dealId: DEAL_ID,
      lpPartyId: PARTY_IDS.lpHarrington,
      committedAmount: 500_000,
      status: 'soft-circle',
      kycStatus: 'todo',
      pitchedAt: '2025-11-05T09:00:00Z',
      softCircledAt: '2025-11-11T14:00:00Z',
      capitalCalls: [],
      distributions: [],
      k1DocumentIds: [],
    },
    {
      id: 'cc000001-0000-4000-8000-000000000004',
      dealId: DEAL_ID,
      lpPartyId: PARTY_IDS.lpPatel,
      committedAmount: 300_000,
      status: 'subscription-signed',
      kycStatus: 'passed',
      pitchedAt: '2025-11-04T16:00:00Z',
      softCircledAt: '2025-11-07T10:00:00Z',
      hardCommittedAt: '2025-11-08T09:00:00Z',
      subscriptionSignedAt: '2025-11-12T11:00:00Z',
      capitalCalls: [],
      distributions: [],
      k1DocumentIds: [],
    },
    {
      id: 'cc000001-0000-4000-8000-000000000005',
      dealId: DEAL_ID,
      lpPartyId: PARTY_IDS.lpRidgemont,
      committedAmount: 150_000,
      status: 'pitched',
      kycStatus: 'todo',
      pitchedAt: '2025-11-06T10:00:00Z',
      capitalCalls: [],
      distributions: [],
      k1DocumentIds: [],
    },
  ],

  // ── Deal-Level Capital Calls ──────────────────────────────────────────────
  // Two calls: one paid (funded LP Sunrise + Patel only), one pending for all funded LPs
  dealCapitalCalls: [
    {
      id: DEAL_CAPITAL_CALL_IDS.call1,
      dealId: DEAL_ID,
      callNumber: 1,
      issuedAt: '2025-11-15T10:00:00Z',
      dueDate: '2025-11-30T23:59:00Z',
      amountPerLp: 160_000,
      // Issued to LPs that are hard-committed or subscription-signed
      recipientLpIds: [
        PARTY_IDS.lpSunrise,
        PARTY_IDS.lpPatel,
      ],
      status: 'paid' as const,
      paidAt: '2025-11-28T14:30:00Z',
      wireReference: 'WR-2025-1128-BW001',
      notes: 'Initial equity drawdown — 20% of commitment',
    },
    {
      id: DEAL_CAPITAL_CALL_IDS.call2,
      dealId: DEAL_ID,
      callNumber: 2,
      issuedAt: '2025-12-01T09:00:00Z',
      dueDate: '2025-12-20T23:59:00Z',
      amountPerLp: 200_000,
      // Second call to soft-circled + subscription LPs
      recipientLpIds: [
        PARTY_IDS.lpSunrise,
        PARTY_IDS.lpChen,
        PARTY_IDS.lpHarrington,
        PARTY_IDS.lpPatel,
      ],
      status: 'pending' as const,
      notes: 'Closing equity drawdown — 25% of commitment. Wire to Westbridge Capital Escrow.',
    },
  ],

  // ── Offering Documents ────────────────────────────────────────────────────
  offeringDocuments: [
    {
      id: OFFERING_DOC_IDS.ppm,
      dealId: DEAL_ID,
      name: 'Bridgewater Flats Private Placement Memorandum',
      type: 'ppm' as const,
      uploadedAt: '2025-11-01T12:00:00Z',
      uploadedByPartyId: PARTY_IDS.sponsorDelgado,
      sizeKb: 4_800,
      isCurrentVersion: true,
      version: 'v2',
      requiresESign: false,
    },
    {
      id: OFFERING_DOC_IDS.subscriptionAgreement,
      dealId: DEAL_ID,
      name: 'LP Subscription Agreement — Bridgewater Flats',
      type: 'subscription-agreement' as const,
      uploadedAt: '2025-11-01T12:30:00Z',
      uploadedByPartyId: PARTY_IDS.sponsorDelgado,
      sizeKb: 1_200,
      isCurrentVersion: true,
      version: 'v1',
      requiresESign: true,
    },
    {
      id: OFFERING_DOC_IDS.capitalCallInstructions,
      dealId: DEAL_ID,
      name: 'Capital Call Wire Instructions',
      type: 'capital-call-instructions' as const,
      uploadedAt: '2025-11-10T09:00:00Z',
      uploadedByPartyId: PARTY_IDS.sponsorDelgado,
      sizeKb: 180,
      isCurrentVersion: true,
      version: 'v1',
      requiresESign: false,
    },
    {
      id: OFFERING_DOC_IDS.accreditationForm,
      dealId: DEAL_ID,
      name: 'Investor Accreditation Form (Form D)',
      type: 'investor-accreditation' as const,
      uploadedAt: '2025-11-01T13:00:00Z',
      uploadedByPartyId: PARTY_IDS.sponsorDelgado,
      sizeKb: 340,
      isCurrentVersion: true,
      version: 'v1',
      requiresESign: true,
    },
  ],

  // ── SDA Model (Sponsor underwriting) ─────────────────────────────────────
  sdaModel: {
    id: SDA_ID,
    dealId: DEAL_ID,
    activeVersionNumber: 4,
    versions: [
      {
        versionNumber: 1,
        scenario: 'base',
        createdAt: '2025-09-16T09:14:00Z',
        createdByPartyId: PARTY_IDS.sponsorDelgado,
        notes: 'Initial underwriting from OM — M&M Bridgewater Crossing PDF',
        isLenderUnderwriting: false,
        inputs: {
          acquisitionPrice: 10_000_000,
          units: 60,
          asIsNoi: 498_340,         // From T-12 in OM
          stabilizedNoi: 612_000,
          exitCapRate: 0.045,
          ltvPct: 0.65,
          interestRatePct: 0.0475,
          amortYears: 25,
          termYears: 5,
          preferredReturnPct: 0.06,
          promotePct: 0.20,
          holdYears: 5,
          vacancyPct: 0.06,
          // Upfront capex budget in the initial capital raise.
          // Value-add capex for this deal is self-funded from post-close NOI,
          // not included in the initial raise — keeps sources == uses.
          capexBudget: 0,
        },
        outputs: {
          entryCapRate: 0.050,
          exitPrice: 13_600_000,
          leveragedIrr: 0.142,
          equityMultiple: 1.78,
          averageCashOnCash: 0.064,
          stabilizedDscr: 1.39,
        },
      },
      {
        versionNumber: 4,
        scenario: 'base',
        createdAt: '2025-11-19T16:45:00Z',
        createdByPartyId: PARTY_IDS.sponsorDelgado,
        notes: 'Final SDA incorporating Berkadia term sheet — 4.75% / 25yr / $6.5M',
        isLenderUnderwriting: false,
        inputs: {
          acquisitionPrice: 10_000_000,
          units: 60,
          asIsNoi: 500_000,         // Sponsor-confirmed
          stabilizedNoi: 608_000,   // canonical
          exitCapRate: 0.045,
          ltvPct: 0.65,
          interestRatePct: 0.0475,
          amortYears: 25,
          termYears: 5,
          preferredReturnPct: 0.06,
          promotePct: 0.20,
          holdYears: 5,
          vacancyPct: 0.06,
          // Upfront capex budget in the initial capital raise.
          // Value-add capex for this deal is self-funded from post-close NOI,
          // not included in the initial raise — keeps sources == uses.
          capexBudget: 0,
        },
        outputs: {
          entryCapRate: 0.0500,     // 5.00% — canonical
          exitPrice: 13_500_000,    // Y5 NOI / 4.5% exit cap — canonical
          leveragedIrr: 0.155,      // ~15.5% midpoint of 14-17% target range
          equityMultiple: 1.90,     // midpoint of 1.80-2.00x
          averageCashOnCash: 0.07,  // midpoint 6-8%
          stabilizedDscr: 1.38,     // $608K / $440.4K — canonical
        },
      },
      {
        versionNumber: 5,
        scenario: 'base',
        createdAt: '2025-11-19T17:00:00Z',
        createdByPartyId: PARTY_IDS.lenderOkafor,
        notes: 'Berkadia internal underwriting — stabilized DSCR covenant check',
        isLenderUnderwriting: true,
        inputs: {
          acquisitionPrice: 10_000_000,
          units: 60,
          asIsNoi: 498_000,         // Berkadia uses T-12 as-delivered
          stabilizedNoi: 608_000,
          exitCapRate: 0.045,
          ltvPct: 0.65,
          interestRatePct: 0.0475,
          amortYears: 25,
          termYears: 5,
          preferredReturnPct: 0.06,
          promotePct: 0.20,
          holdYears: 5,
          vacancyPct: 0.065,        // Berkadia is slightly more conservative on vacancy
          capexBudget: 0,           // Consistent with sponsor model — value-add from operations
        },
        outputs: {
          entryCapRate: 0.0498,
          exitPrice: 13_500_000,
          leveragedIrr: 0.152,
          equityMultiple: 1.87,
          averageCashOnCash: 0.068,
          stabilizedDscr: 1.38,     // canonical
        },
      },
    ],
  },

  // ── AI Agent Actions ──────────────────────────────────────────────────────
  aiAgentActions: [
    {
      id: 'aaa00001-0000-4000-8000-000000000001',
      dealId: DEAL_ID,
      agentName: 'underwriter-agent',
      stage: 'sourcing',
      invokedAt: '2025-09-16T09:14:00Z',
      invokedByPartyId: PARTY_IDS.sponsorDelgado,
      inputSummary: 'OM: Bridgewater Crossing Apartments.pdf (2 pages, M&M format)',
      inputDocumentIds: [],
      outputSummary: 'Proposed SDA v1: 5.00% entry cap, 14.2% IRR (base), 1.78x EM',
      outputDocumentIds: [],
      status: 'approved',
      approvedByPartyId: PARTY_IDS.sponsorDelgado,
      approvedAt: '2025-09-16T09:45:00Z',
    },
    {
      id: 'aaa00001-0000-4000-8000-000000000002',
      dealId: DEAL_ID,
      agentName: 'dd-agent',
      stage: 'dd',
      invokedAt: '2025-10-30T08:55:00Z',
      invokedByPartyId: PARTY_IDS.sponsorDelgado,
      inputSummary: 'Inspection PCA + Phase I ESA (Bridgewater Flats)',
      inputDocumentIds: [DOC_IDS.roofStructural, DOC_IDS.phaseI],
      outputSummary: 'DD summary: Roof risk MEDIUM (cost-to-cure $180K est.), Environmental risk LOW. Phase I clean; REC flagged near eastern drain for Phase II.',
      outputDocumentIds: [],
      status: 'pending-approval',
    },
  ],

  // ── Integrations ──────────────────────────────────────────────────────────
  integrations: {
    yardi: { status: 'not-configured' },
    appfolio: { status: 'not-configured' },
    docusign: {
      status: 'ok',
      lastSyncedAt: '2025-11-12T14:30:00Z',
    },
    calendarFeed: { status: 'not-configured' },
    kyc: { status: 'stale', lastSyncedAt: '2025-11-10T09:00:00Z' },
  },

  // ── Closing stage data ──────────────────────────────────────────────────
  closingChecklist,
  lenderConditions,
  titleCommitment,
  recordingStatus,
  closingDate: '2025-11-28T14:00:00Z',

  // ── Sourcing / LOI stage data ─────────────────────────────────────────────
  iois,
  loi,
  offeringMemorandum: {
    label: 'Bridgewater Flats — Offering Memorandum (Marcus & Millichap)',
    downloadUrl: '/mock-docs/bridgewater-flats-om.pdf',
  },

  // ── Asset Management + Exit stage data ────────────────────────────────────
  assetManagement,

  createdAt: '2025-09-15T12:00:00Z',
  updatedAt: '2025-11-12T16:45:00Z',
};
