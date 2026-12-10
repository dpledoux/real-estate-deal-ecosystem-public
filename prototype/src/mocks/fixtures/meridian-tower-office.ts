import { type Deal } from '@/schemas/Deal';

const DEAL_ID  = '40000000-0000-4000-8000-000000000001';
const PROP_ID  = '40000000-0000-4000-8000-000000000002';
const SDA_ID   = '40000000-0000-4000-8000-000000000003';
const CC_ID1   = '40000000-0000-4000-8000-000000000020';
const CC_ID2   = '40000000-0000-4000-8000-000000000021';
const LC_ID1   = '40000000-0000-4000-8000-000000000030';
const LC_ID2   = '40000000-0000-4000-8000-000000000031';
const LC_ID3   = '40000000-0000-4000-8000-000000000032';
const TE_ID1   = '40000000-0000-4000-8000-000000000040';
const REC_ID1  = '40000000-0000-4000-8000-000000000050';
const REC_ID2  = '40000000-0000-4000-8000-000000000051';

export const MERIDIAN_PARTY_IDS = {
  sponsor:  '40000000-0000-4000-8000-000000000010',
  lender:   '40000000-0000-4000-8000-000000000011',
  attorney: '40000000-0000-4000-8000-000000000012',
  title:    '40000000-0000-4000-8000-000000000013',
} as const;

/**
 * Meridian Tower Office — closing stage, live. Office, Charlotte NC.
 * Has sponsor + lender + attorney + title parties, so projectDeal hides
 * targetEquityRaise from lender/attorney/title — exercises Story-2 projection diffs.
 * SDA has a lender-underwriting version so lender sees the model, attorney/title don't.
 */
export const meridianTowerOffice: Deal = {
  id:               DEAL_ID,
  name:             'Meridian Tower Office',
  status:           'live',
  currentStage:     'closing',
  acquisitionPrice: 38_600_000,
  targetEquityRaise: 14_515_000,

  property: {
    id:           PROP_ID,
    name:         'Meridian Tower',
    addressLine1: '400 Commerce Avenue',
    city:         'Charlotte',
    state:        'NC',
    postalCode:   '28202',
    market:       'Charlotte, NC',
    submarket:    'Uptown / CBD',
    propertyType: 'office',
    units:        42,
    yearBuilt:    2005,
    condition:    'good',
    currentAvgRent: 38_000,
    marketAvgRent:  42_000,
    occupancyPct:   0.87,
    currentNoi:  2_046_000,
    askingPrice: 39_500_000,
    rentRoll: [],
    photos: [],
    marketContext: {
      submarket: 'Uptown / CBD',
      recentComps: [
        { name: 'Tryon Street Plaza (170k SF)', salePrice: 40_200_000, capRate: 0.052, saleDate: 'Apr 2026' },
        { name: 'Centerpoint Office Tower (155k SF)', salePrice: 36_100_000, capRate: 0.054, saleDate: 'Feb 2026' },
      ],
    },
  },

  parties: [
    {
      id: MERIDIAN_PARTY_IDS.sponsor, role: 'sponsor',
      personName: 'Marcus Delgado', firmName: 'Westbridge Capital Partners',
      email: 'mdelgado@westbridge.com', isCoSponsor: false,
    },
    {
      id: MERIDIAN_PARTY_IDS.lender, role: 'lender',
      personName: 'Sofia Reyes', firmName: 'Meridian Bridge Lending',
      email: 'sreyes@meridianlending.com', isCoSponsor: false,
    },
    {
      id: MERIDIAN_PARTY_IDS.attorney, role: 'attorney',
      personName: 'Gregory Okafor', firmName: 'Okafor & Lindqvist LLP',
      email: 'gokafor@okafarlindqvist.com', isCoSponsor: false,
    },
    {
      id: MERIDIAN_PARTY_IDS.title, role: 'title',
      personName: 'Helen Vasquez', firmName: 'Cornerstone Title Co.',
      email: 'hvasquez@cornerstonetitle.com', isCoSponsor: false,
    },
  ],

  documents:          [],
  tasks:              [],
  capitalCommitments: [],
  dealCapitalCalls:   [],
  offeringDocuments:  [],
  aiAgentActions:     [],
  iois:               [],

  closingChecklist: [
    {
      id: CC_ID1, itemNumber: 1, name: 'PSA executed by all parties',
      ownerRole: 'attorney', category: 'legal',
      status: 'done',
    },
    {
      id: CC_ID2, itemNumber: 2, name: 'Lender loan commitment issued',
      ownerRole: 'lender', category: 'lender',
      status: 'in-progress',
    },
  ],

  lenderConditions: [
    {
      id: LC_ID1, conditionNumber: 1,
      description: 'Title commitment clear of material exceptions',
      status: 'outstanding',
      waived: false,
    },
    {
      id: LC_ID2, conditionNumber: 2,
      description: 'Appraisal at or above $38.6M purchase price',
      status: 'satisfied',
      evidence: 'Appraisal dated May 15, 2026. As-is value $39.1M. LTV = 70.8%. Accepted.',
      waived: false,
    },
    {
      id: LC_ID3, conditionNumber: 3,
      description: 'ALTA extended coverage insurance binder received',
      status: 'outstanding',
      waived: false,
    },
  ],

  titleCommitment: {
    issuedDate: '2026-04-10T00:00:00Z',
    status: 'exceptions-pending',
    exceptions: [
      {
        id: TE_ID1,
        description: 'Existing mortgage lien (to be paid off at closing from seller proceeds)',
        resolvedStatus: 'approved-attorney',
      },
    ],
  },

  recordingStatus: {
    targetRecordingDate: '2026-06-20T23:59:00Z',
    milestones: [
      {
        id: REC_ID1, key: 'deed-prepared', label: 'Deed Prepared',
        ownerRole: 'attorney', status: 'pending',
      },
      {
        id: REC_ID2, key: 'deed-signed', label: 'Deed Signed at Closing',
        ownerRole: 'sponsor', status: 'pending',
      },
    ],
  },

  closingDate: '2026-06-15T14:00:00Z',

  sdaModel: {
    id: SDA_ID, dealId: DEAL_ID,
    activeVersionNumber: 1,
    versions: [
      {
        versionNumber: 1, scenario: 'base',
        createdAt: '2026-03-01T09:00:00Z', createdByPartyId: MERIDIAN_PARTY_IDS.sponsor,
        inputs: {
          acquisitionPrice: 38_600_000, units: 42,
          asIsNoi:       2_046_000,
          stabilizedNoi: 2_400_000,
          exitCapRate:   0.055,
          ltvPct:        0.72,
          interestRatePct: 0.068,
          amortYears:    25, termYears: 7,
          preferredReturnPct: 0.07, promotePct: 0.20,
          holdYears: 5, vacancyPct: 0.10, capexBudget: 0,
        },
        outputs: {
          entryCapRate:       0.053,
          exitPrice:          43_636_364,
          leveragedIrr:       0.131,
          equityMultiple:     1.68,
          averageCashOnCash:  0.058,
          stabilizedDscr:     1.21,
        },
        isLenderUnderwriting: false,
      },
      {
        versionNumber: 2, scenario: 'base',
        createdAt: '2026-03-15T11:00:00Z', createdByPartyId: MERIDIAN_PARTY_IDS.lender,
        notes: 'Lender underwriting — conservative vacancy 15%, stress LTV 75%',
        inputs: {
          acquisitionPrice: 38_600_000, units: 42,
          asIsNoi:       2_046_000,
          stabilizedNoi: 2_200_000,
          exitCapRate:   0.060,
          ltvPct:        0.75,
          interestRatePct: 0.068,
          amortYears:    25, termYears: 7,
          preferredReturnPct: 0.07, promotePct: 0.20,
          holdYears: 5, vacancyPct: 0.15, capexBudget: 0,
        },
        outputs: {
          entryCapRate:       0.053,
          exitPrice:          36_666_667,
          leveragedIrr:       0.118,
          equityMultiple:     1.52,
          averageCashOnCash:  0.048,
          stabilizedDscr:     1.24,
        },
        isLenderUnderwriting: true,
      },
    ],
  },

  integrations: {
    yardi:       { status: 'not-configured' },
    appfolio:    { status: 'not-configured' },
    docusign:    { status: 'ok', lastSyncedAt: '2026-04-10T12:00:00Z' },
    calendarFeed:{ status: 'not-configured' },
    kyc:         { status: 'not-configured' },
  },

  createdAt: '2026-02-15T10:00:00Z',
  updatedAt: '2026-05-20T14:00:00Z',
};
