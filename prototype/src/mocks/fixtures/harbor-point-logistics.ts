import { type Deal } from '@/schemas/Deal';

const DEAL_ID   = '20000000-0000-4000-8000-000000000001';
const PROP_ID   = '20000000-0000-4000-8000-000000000002';
const SDA_ID    = '20000000-0000-4000-8000-000000000003';
const SPONSOR   = '20000000-0000-4000-8000-000000000010';
const BROKER    = '20000000-0000-4000-8000-000000000011';

/** Harbor Point Logistics — sourcing stage, live. Industrial, Long Beach CA. */
export const harborPointLogistics: Deal = {
  id:               DEAL_ID,
  name:             'Harbor Point Logistics',
  status:           'live',
  currentStage:     'sourcing',
  acquisitionPrice: 27_900_000,
  targetEquityRaise: 9_765_000,

  property: {
    id:           PROP_ID,
    name:         'Harbor Point Logistics Center',
    addressLine1: '8800 Seaport Boulevard',
    city:         'Long Beach',
    state:        'CA',
    postalCode:   '90802',
    market:       'Long Beach, CA',
    submarket:    'Harbor Gateway / Port Complex',
    propertyType: 'industrial',
    units:        3,
    yearBuilt:    2008,
    condition:    'good',
    currentAvgRent: 58_000,
    marketAvgRent:  63_000,
    occupancyPct:   0.97,
    currentNoi:  1_673_400,
    askingPrice: 28_500_000,
    rentRoll: [],
    photos: [],
    marketContext: {
      submarket: 'Harbor Gateway / Port Complex',
      recentComps: [
        { name: 'Pacific Gateway DC (310k SF)', salePrice: 26_100_000, capRate: 0.058, saleDate: 'Mar 2026' },
        { name: 'Shoreline Logistics Park (280k SF)', salePrice: 24_800_000, capRate: 0.061, saleDate: 'Jan 2026' },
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
      personName: 'Dana Whitfield', firmName: 'CBRE Industrial — Los Angeles',
      email: 'dwhitfield@cbre.com', isCoSponsor: false,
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

  sdaModel: {
    id: SDA_ID, dealId: DEAL_ID,
    activeVersionNumber: 1,
    versions: [{
      versionNumber: 1, scenario: 'base',
      createdAt: '2026-05-10T09:00:00Z', createdByPartyId: SPONSOR,
      inputs: {
        acquisitionPrice: 27_900_000, units: 3,
        asIsNoi:       1_673_400,
        stabilizedNoi: 1_840_000,
        exitCapRate:   0.055,
        ltvPct:        0.58,
        interestRatePct: 0.065,
        amortYears:    25, termYears: 7,
        preferredReturnPct: 0.07, promotePct: 0.20,
        holdYears: 5, vacancyPct: 0.03, capexBudget: 0,
      },
      outputs: {
        entryCapRate:       0.060,
        exitPrice:          33_454_545,
        leveragedIrr:       0.158,
        equityMultiple:     1.82,
        averageCashOnCash:  0.071,
        stabilizedDscr:     1.31,
      },
      isLenderUnderwriting: false,
    }],
  },

  integrations: {
    yardi:       { status: 'not-configured' },
    appfolio:    { status: 'not-configured' },
    docusign:    { status: 'not-configured' },
    calendarFeed:{ status: 'not-configured' },
    kyc:         { status: 'not-configured' },
  },

  createdAt: '2026-05-05T10:00:00Z',
  updatedAt: '2026-05-10T09:00:00Z',
};
