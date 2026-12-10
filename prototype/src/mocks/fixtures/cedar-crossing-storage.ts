import { type Deal } from '@/schemas/Deal';

const DEAL_ID = '50000000-0000-4000-8000-000000000001';
const PROP_ID = '50000000-0000-4000-8000-000000000002';
const SDA_ID  = '50000000-0000-4000-8000-000000000003';
const CR_ID1  = '50000000-0000-4000-8000-000000000020';
const CR_ID2  = '50000000-0000-4000-8000-000000000021';
const DIST_ID1 = '50000000-0000-4000-8000-000000000030';
const DIST_ID2 = '50000000-0000-4000-8000-000000000031';
const SPONSOR = '50000000-0000-4000-8000-000000000010';

/** Cedar Crossing Storage — asset-mgmt stage, closed-won. Self-storage (industrial), Asheville NC. */
export const cedarCrossingStorage: Deal = {
  id:               DEAL_ID,
  name:             'Cedar Crossing Storage',
  status:           'closed-won',
  currentStage:     'asset-mgmt',
  acquisitionPrice: 9_840_000,
  targetEquityRaise: 3_936_000,

  property: {
    id:           PROP_ID,
    name:         'Cedar Crossing Self Storage',
    addressLine1: '6710 Old Mill Road',
    city:         'Asheville',
    state:        'NC',
    postalCode:   '28806',
    market:       'Asheville, NC',
    submarket:    'West Asheville',
    propertyType: 'industrial',
    units:        640,
    yearBuilt:    2012,
    condition:    'excellent',
    currentAvgRent: 96,
    marketAvgRent:  105,
    occupancyPct:  0.94,
    currentNoi:    738_200,
    rentRoll: [],
    photos: [],
    marketContext: {
      submarket: 'West Asheville',
      recentComps: [
        { name: 'Tunnel Road Storage (580 units)', salePrice: 8_700_000, capRate: 0.073, saleDate: 'Sep 2024' },
        { name: 'Blue Ridge Mini Storage (700 units)', salePrice: 10_900_000, capRate: 0.071, saleDate: 'Jun 2024' },
      ],
    },
  },

  parties: [
    {
      id: SPONSOR, role: 'sponsor',
      personName: 'Marcus Delgado', firmName: 'Westbridge Capital Partners',
      email: 'mdelgado@westbridge.com', isCoSponsor: false,
    },
  ],

  documents:          [],
  tasks:              [],
  capitalCommitments: [],
  dealCapitalCalls:   [],
  offeringDocuments:  [],
  aiAgentActions:     [],
  closingChecklist:   [],
  lenderConditions:   [],
  iois:               [],

  assetManagement: {
    noiRecords: [
      { month: '2025-10', budgetNoi: 60_000, actualNoi: 61_200, variancePct: 0.020 },
      { month: '2025-11', budgetNoi: 60_000, actualNoi: 62_500, variancePct: 0.042 },
      { month: '2025-12', budgetNoi: 62_500, actualNoi: 63_800, variancePct: 0.021 },
      { month: '2026-01', budgetNoi: 62_500, actualNoi: 64_200, variancePct: 0.027 },
    ],
    covenantReports: [
      {
        id: CR_ID1, period: 'Q4 2025',
        reportedAt: '2026-01-15T10:00:00Z',
        dscr: 1.55, ltv: 0.530,
        debtService: 290_000,
        trailingNoi: 449_500,
        status: 'on-track',
      },
      {
        id: CR_ID2, period: 'Q1 2026',
        reportedAt: '2026-04-15T10:00:00Z',
        dscr: 1.58, ltv: 0.518,
        debtService: 290_000,
        trailingNoi: 458_000,
        status: 'on-track',
      },
    ],
    exitStrategy: {
      selectedStrategy: 'sale',
      targetExitDate: '2028-12-31T23:59:00Z',
      exitCapRate: 0.062,
      projectedExitPrice: 13_200_000,
      notes: 'Sale at stabilized value. Year 4 exit assumed Dec 2028.',
    },
    distributions: [
      {
        id: DIST_ID1, period: 'Q3 2025',
        distributionDate: '2025-10-01T09:00:00Z',
        amountPerLp: 5_000, totalAmount: 20_000,
        status: 'paid',
        notes: 'Q3 2025 preferred return (7% annualized)',
      },
      {
        id: DIST_ID2, period: 'Q4 2025',
        distributionDate: '2026-01-01T09:00:00Z',
        amountPerLp: 5_000, totalAmount: 20_000,
        status: 'paid',
        notes: 'Q4 2025 preferred return',
      },
    ],
  },

  sdaModel: {
    id: SDA_ID, dealId: DEAL_ID,
    activeVersionNumber: 1,
    versions: [{
      versionNumber: 1, scenario: 'base',
      createdAt: '2025-03-01T09:00:00Z', createdByPartyId: SPONSOR,
      inputs: {
        acquisitionPrice: 9_840_000, units: 640,
        asIsNoi:       738_200,
        stabilizedNoi: 820_000,
        exitCapRate:   0.062,
        ltvPct:        0.55,
        interestRatePct: 0.060,
        amortYears:    25, termYears: 7,
        preferredReturnPct: 0.07, promotePct: 0.20,
        holdYears: 4, vacancyPct: 0.06, capexBudget: 0,
      },
      outputs: {
        entryCapRate:       0.075,
        exitPrice:          13_225_806,
        leveragedIrr:       0.216,
        equityMultiple:     2.14,
        averageCashOnCash:  0.098,
        stabilizedDscr:     1.55,
      },
      isLenderUnderwriting: false,
    }],
  },

  integrations: {
    yardi:       { status: 'not-configured' },
    appfolio:    { status: 'ok', lastSyncedAt: '2026-06-01T08:00:00Z' },
    docusign:    { status: 'ok', lastSyncedAt: '2025-09-15T10:00:00Z' },
    calendarFeed:{ status: 'not-configured' },
    kyc:         { status: 'not-configured' },
  },

  createdAt: '2025-03-01T10:00:00Z',
  updatedAt: '2026-06-01T08:00:00Z',
};
