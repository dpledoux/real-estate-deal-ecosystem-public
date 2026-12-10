import { type Deal } from '@/schemas/Deal';

const DEAL_ID = '60000000-0000-4000-8000-000000000001';
const PROP_ID = '60000000-0000-4000-8000-000000000002';
const SDA_ID  = '60000000-0000-4000-8000-000000000003';
const SPONSOR = '60000000-0000-4000-8000-000000000010';
const BROKER  = '60000000-0000-4000-8000-000000000011';

/** Lakeshore Turnaround Office — exit stage, on-hold. Office value-add, Cleveland OH. */
export const lakeshoreTurnaround: Deal = {
  id:               DEAL_ID,
  name:             'Lakeshore Turnaround Office',
  status:           'on-hold',
  currentStage:     'exit',
  acquisitionPrice: 6_120_000,
  targetEquityRaise: 1_836_000,

  property: {
    id:           PROP_ID,
    name:         'Lakeshore Office Building',
    addressLine1: '92 Harborview Lane',
    city:         'Cleveland',
    state:        'OH',
    postalCode:   '44114',
    market:       'Cleveland, OH',
    submarket:    'Downtown Cleveland / Waterfront',
    propertyType: 'office',
    units:        12,
    yearBuilt:    1998,
    condition:    'fair',
    currentAvgRent: 9_200,
    marketAvgRent:  11_500,
    occupancyPct:   0.72,
    askingPrice:   6_500_000,
    rentRoll: [],
    photos: [],
    valueAddDescription: 'Value-add repositioning: lease-up from 72% to 90%+ occupancy via tenant improvements and rent-to-market program. Exit delayed pending market recovery.',
    marketContext: {
      submarket: 'Downtown Cleveland / Waterfront',
      recentComps: [
        { name: 'E. 9th Street Tower (85k SF)', salePrice: 5_800_000, capRate: 0.071, saleDate: 'Jul 2025' },
      ],
    },
  },

  parties: [
    {
      id: SPONSOR, role: 'sponsor',
      personName: 'Marcus Delgado', firmName: 'Westbridge Capital Partners',
      email: 'mdelgado@westbridge.com', isCoSponsor: false,
    },
    {
      id: BROKER, role: 'broker',
      personName: 'Chris Harrington', firmName: 'Colliers International — Cleveland',
      email: 'charrington@colliers.com', isCoSponsor: false,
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
      { month: '2025-01', budgetNoi: 20_000, actualNoi: -18_400, variancePct: -1.920 },
      { month: '2025-02', budgetNoi: 20_000, actualNoi: -12_000, variancePct: -1.600 },
      { month: '2025-03', budgetNoi: 22_000, actualNoi:   5_200, variancePct: -0.764 },
      { month: '2025-04', budgetNoi: 22_000, actualNoi:   8_600, variancePct: -0.609 },
      { month: '2025-05', budgetNoi: 24_000, actualNoi:  14_200, variancePct: -0.408 },
      { month: '2025-06', budgetNoi: 24_000, actualNoi:  18_500, variancePct: -0.229 },
    ],
    covenantReports: [],
    exitStrategy: {
      selectedStrategy: 'sale',
      targetExitDate:   '2027-06-30T23:59:00Z',
      exitCapRate:       0.075,
      projectedExitPrice: 9_200_000,
      notes: 'Exit delayed — deal on hold pending lease-up. Target Q2 2027 sale at stabilized value once NOI positive for 3 consecutive quarters.',
    },
    distributions: [],
  },

  sdaModel: {
    id: SDA_ID, dealId: DEAL_ID,
    activeVersionNumber: 1,
    versions: [{
      versionNumber: 1, scenario: 'base',
      createdAt: '2024-09-01T09:00:00Z', createdByPartyId: SPONSOR,
      inputs: {
        acquisitionPrice: 6_120_000, units: 12,
        asIsNoi:       -184_300,
        stabilizedNoi:  690_000,
        exitCapRate:    0.075,
        ltvPct:         0.70,
        interestRatePct: 0.072,
        amortYears:    25, termYears: 7,
        preferredReturnPct: 0.08, promotePct: 0.20,
        holdYears: 3, vacancyPct: 0.15,
        capexBudget: 850_000,
      },
      outputs: {
        entryCapRate:       -0.030,
        exitPrice:          9_200_000,
        leveragedIrr:       0.124,
        equityMultiple:     1.55,
        averageCashOnCash:  0.042,
        stabilizedDscr:     1.20,
      },
      isLenderUnderwriting: false,
    }],
  },

  integrations: {
    yardi:       { status: 'not-configured' },
    appfolio:    { status: 'stale', lastSyncedAt: '2025-12-01T08:00:00Z', errorMessage: 'Sync paused — deal on hold' },
    docusign:    { status: 'not-configured' },
    calendarFeed:{ status: 'not-configured' },
    kyc:         { status: 'not-configured' },
  },

  createdAt: '2024-09-01T10:00:00Z',
  updatedAt: '2026-04-15T14:00:00Z',
};
