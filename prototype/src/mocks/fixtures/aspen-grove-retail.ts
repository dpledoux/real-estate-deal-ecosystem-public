import { type Deal } from '@/schemas/Deal';

const DEAL_ID = '30000000-0000-4000-8000-000000000001';
const PROP_ID = '30000000-0000-4000-8000-000000000002';
const SDA_ID  = '30000000-0000-4000-8000-000000000003';
const IOI1_ID = '30000000-0000-4000-8000-000000000020';
const IOI2_ID = '30000000-0000-4000-8000-000000000021';
const SPONSOR = '30000000-0000-4000-8000-000000000010';
const BROKER  = '30000000-0000-4000-8000-000000000011';
const LENDER  = '30000000-0000-4000-8000-000000000012';

/** Aspen Grove Retail Center — LOI stage, live. Retail, Boulder CO. */
export const aspenGroveRetail: Deal = {
  id:               DEAL_ID,
  name:             'Aspen Grove Retail Center',
  status:           'live',
  currentStage:     'loi',
  acquisitionPrice: 14_275_000,
  targetEquityRaise: 5_138_000,

  property: {
    id:           PROP_ID,
    name:         'Aspen Grove Retail Center',
    addressLine1: '215 Foothill Parkway',
    city:         'Boulder',
    state:        'CO',
    postalCode:   '80302',
    market:       'Boulder, CO',
    submarket:    'Highway 36 Corridor',
    propertyType: 'retail',
    units:        18,
    yearBuilt:    2001,
    condition:    'good',
    currentAvgRent: 4_800,
    marketAvgRent:  5_300,
    occupancyPct:   0.91,
    currentNoi:    982_600,
    askingPrice:   14_750_000,
    rentRoll: [],
    photos: [],
    marketContext: {
      submarket: 'Highway 36 Corridor',
      recentComps: [
        { name: 'Pearl Street Commons (92k SF)', salePrice: 13_200_000, capRate: 0.069, saleDate: 'Feb 2026' },
        { name: 'Flatirons Marketplace (110k SF)', salePrice: 16_800_000, capRate: 0.065, saleDate: 'Dec 2025' },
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
      personName: 'Jordan Patel', firmName: 'Marcus & Millichap — Denver',
      email: 'jpatel@mm.com', isCoSponsor: false,
    },
    {
      id: LENDER, role: 'lender',
      personName: 'Sofia Reyes', firmName: 'Meridian Bridge Lending',
      email: 'sreyes@meridianlending.com', isCoSponsor: false,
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

  iois: [
    {
      id: IOI1_ID,
      submittedDate: '2026-02-15T11:00:00Z',
      submittedBy: 'Westbridge Capital Partners',
      submittedByPartyId: SPONSOR,
      priceIndicated: 13_800_000,
      status: 'replaced-by-loi',
      sellerResponse: 'Seller countered at $14.275M; agreed to proceed to LOI.',
      responseDate: '2026-02-18T14:00:00Z',
      contingencies: [
        { type: 'Inspection', description: '30-day inspection period' },
        { type: 'Financing', description: 'Subject to lender commitment' },
      ],
    },
    {
      id: IOI2_ID,
      submittedDate: '2026-02-20T09:00:00Z',
      submittedBy: 'Westbridge Capital Partners',
      submittedByPartyId: SPONSOR,
      priceIndicated: 14_275_000,
      status: 'replaced-by-loi',
      sellerResponse: 'Accepted — proceed to LOI negotiation.',
      responseDate: '2026-02-22T10:00:00Z',
      contingencies: [
        { type: 'Inspection', description: '45-day inspection period' },
        { type: 'Financing', description: 'Subject to lender commitment at 6.5% or better' },
        { type: 'Appraisal', description: 'Lender-ordered appraisal at or above purchase price' },
      ],
    },
  ],

  loi: {
    status: 'signed',
    signedDate: '2026-03-01T15:00:00Z',
    expirationDate: '2026-03-31T23:59:00Z',
    purchasePrice: 14_275_000,
    emd: 285_000,
    emdStatus: 'deposited',
    closingDateTarget: '2026-04-15T14:00:00Z',
    sellerCarryback: 0,
    contingencies: [
      {
        type: 'Financing',
        description: 'Financing contingency — 45 days from LOI execution',
        daysToRemove: 45,
        status: 'pending',
        isLegalTerm: false,
        isFinancingTerm: true,
      },
      {
        type: 'Inspection',
        description: 'Physical inspection of all retail suites — 45 days',
        daysToRemove: 45,
        status: 'pending',
        isLegalTerm: false,
        isFinancingTerm: false,
      },
    ],
    versions: [
      {
        versionNumber: 1, date: '2026-02-25T10:00:00Z',
        fromParty: 'Westbridge Capital Partners (Buyer)',
        summary: 'Initial LOI — $14.1M, 45-day close, $200K EMD',
        purchasePrice: 14_100_000,
      },
      {
        versionNumber: 2, date: '2026-03-01T15:00:00Z',
        fromParty: 'Seller',
        summary: 'Accepted at $14.275M / 45-day close / $285K EMD',
        purchasePrice: 14_275_000,
      },
    ],
    negotiationTrack: [
      {
        party: 'Buyer (Westbridge)', date: '2026-02-25T10:00:00Z',
        action: 'submitted', note: 'LOI v1 submitted',
      },
      {
        party: 'Seller', date: '2026-03-01T15:00:00Z',
        action: 'accepted', note: 'Accepted all terms. Signed via DocuSign.',
      },
    ],
  },

  sdaModel: {
    id: SDA_ID, dealId: DEAL_ID,
    activeVersionNumber: 1,
    versions: [{
      versionNumber: 1, scenario: 'base',
      createdAt: '2026-02-10T09:00:00Z', createdByPartyId: SPONSOR,
      inputs: {
        acquisitionPrice: 14_275_000, units: 18,
        asIsNoi:       982_600,
        stabilizedNoi: 1_120_000,
        exitCapRate:   0.062,
        ltvPct:        0.61,
        interestRatePct: 0.065,
        amortYears:    25, termYears: 7,
        preferredReturnPct: 0.07, promotePct: 0.20,
        holdYears: 5, vacancyPct: 0.07, capexBudget: 0,
      },
      outputs: {
        entryCapRate:       0.068,
        exitPrice:          18_064_516,
        leveragedIrr:       0.192,
        equityMultiple:     2.01,
        averageCashOnCash:  0.082,
        stabilizedDscr:     1.27,
      },
      isLenderUnderwriting: false,
    }],
  },

  integrations: {
    yardi:       { status: 'not-configured' },
    appfolio:    { status: 'not-configured' },
    docusign:    { status: 'ok', lastSyncedAt: '2026-03-01T15:30:00Z' },
    calendarFeed:{ status: 'not-configured' },
    kyc:         { status: 'not-configured' },
  },

  createdAt: '2026-02-01T10:00:00Z',
  updatedAt: '2026-03-01T15:30:00Z',
};
