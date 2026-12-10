/**
 * Realistic real-estate mock data for the domain pattern gallery (REA-8).
 *
 * CRITICAL: no `new Date()` anywhere — all display dates are pre-baked strings
 * so jsdom/CI render output is timezone-stable. Financial values use realistic,
 * non-round ranges (cap rate 4.5–9.5%, IRR 12–22%, LTV 55–75%, DSCR 1.20–1.55,
 * price $2M–$40M, NOI $150K–$3.5M). Edge-case fixtures (long names, negative
 * NOI, zero/null cap rate, missing parties/financials) are exported separately.
 */

/* ─────────────────────────────────────────────── Domain enums (no magic strings) */

export const PERSONA_IDS = [
  'sponsor',
  'investor',
  'lp',
  'broker',
  'lender',
  'attorney',
  'title',
] as const;
export type PersonaId = (typeof PERSONA_IDS)[number];

export const PERSONA_LABEL: Record<PersonaId, string> = {
  sponsor: 'Sponsor',
  investor: 'Investor',
  lp: 'Investor',
  broker: 'Broker',
  lender: 'Lender',
  attorney: 'Attorney',
  title: 'Title',
};

export const DEAL_STAGE_IDS = [
  'sourcing',
  'underwriting',
  'loi',
  'dd',
  'closing',
  'asset-mgmt',
] as const;
export type DealStageId = (typeof DEAL_STAGE_IDS)[number];

export const DEAL_STAGE_LABEL: Record<DealStageId, string> = {
  sourcing: 'Sourcing',
  underwriting: 'Underwriting',
  loi: 'LOI',
  dd: 'Due Diligence',
  closing: 'Closing',
  'asset-mgmt': 'Asset Mgmt',
};

export const DEAL_STATUSES = [
  'on-track',
  'at-risk',
  'blocked',
  'closed',
  'draft',
] as const;
export type DealStatus = (typeof DEAL_STATUSES)[number];

export const DEAL_STATUS_LABEL: Record<DealStatus, string> = {
  'on-track': 'On Track',
  'at-risk': 'At Risk',
  blocked: 'Blocked',
  closed: 'Closed',
  draft: 'Draft',
};

/* ─────────────────────────────────────────────────────────────────── Seed types */

export interface PartySeed {
  id: string;
  name: string;
  /** Firm or organization the party represents. */
  firm: string;
  persona: PersonaId;
}

export interface DocSeed {
  id: string;
  name: string;
  /** Semantic document kind, drives the row icon. */
  kind: 'om' | 'financial' | 'legal' | 'title' | 'image' | 'other';
  version: string;
  uploadedBy: string;
  /** Pre-baked display string — NEVER a Date. */
  uploadedAt: string;
}

/**
 * Financials are intentionally optional so patterns can prove missing-data
 * handling (em-dash, not NaN/$NaN).
 */
export interface DealFinancials {
  /** Purchase price in whole dollars. */
  price?: number;
  /** Net operating income in whole dollars (can be negative). */
  noi?: number;
  /** Cap rate as a percent number, e.g. 6.25 (can be 0 or null). */
  capRate?: number | null;
  /** Internal rate of return as a percent number, e.g. 17.4. */
  irr?: number;
  /** Loan-to-value as a percent number, e.g. 65. */
  ltv?: number;
  /** Debt service coverage ratio, e.g. 1.34. */
  dscr?: number;
}

export interface DealSeed {
  id: string;
  name: string;
  address: string;
  market: string;
  assetType: string;
  stage: DealStageId;
  status: DealStatus;
  financials: DealFinancials;
  parties: PartySeed[];
}

/* ───────────────────────────────────────────────────────────────────── Parties */

export const PARTIES: Record<PersonaId, PartySeed> = {
  sponsor: {
    id: 'p-sponsor',
    name: 'Marcus Thorne',
    firm: 'Thorne Capital Partners',
    persona: 'sponsor',
  },
  investor: {
    id: 'p-investor',
    name: 'Priya Nadkarni',
    firm: 'Evergreen Family Office',
    persona: 'investor',
  },
  lp: {
    id: 'p-lp',
    name: 'Priya Nadkarni',
    firm: 'Evergreen Family Office',
    persona: 'lp',
  },
  broker: {
    id: 'p-broker',
    name: 'Dana Whitfield',
    firm: 'Whitfield & Cross CRE',
    persona: 'broker',
  },
  lender: {
    id: 'p-lender',
    name: 'Sofia Reyes',
    firm: 'Meridian Bridge Lending',
    persona: 'lender',
  },
  attorney: {
    id: 'p-attorney',
    name: 'Gregory Okafor',
    firm: 'Okafor & Lindqvist LLP',
    persona: 'attorney',
  },
  title: {
    id: 'p-title',
    name: 'Helen Vasquez',
    firm: 'Cornerstone Title Co.',
    persona: 'title',
  },
};

/** All six personas as an array for per-persona showcase rows. */
export const ALL_PARTIES: PartySeed[] = PERSONA_IDS.map((p) => PARTIES[p]);

/* ─────────────────────────────────────────────────────────────────── Documents */

export const DOCUMENTS: DocSeed[] = [
  {
    id: 'd-om',
    name: 'Offering Memorandum — Bridgewater Flats',
    kind: 'om',
    version: 'v3.2',
    uploadedBy: 'Marcus Thorne',
    uploadedAt: 'Apr 14, 2026',
  },
  {
    id: 'd-proforma',
    name: 'Underwriting Pro Forma (10-yr hold)',
    kind: 'financial',
    version: 'v1.8',
    uploadedBy: 'Marcus Thorne',
    uploadedAt: 'Apr 11, 2026',
  },
  {
    id: 'd-psa',
    name: 'Purchase & Sale Agreement (executed)',
    kind: 'legal',
    version: 'v2.0',
    uploadedBy: 'Gregory Okafor',
    uploadedAt: 'Apr 09, 2026',
  },
  {
    id: 'd-title',
    name: 'Preliminary Title Commitment',
    kind: 'title',
    version: 'v1.0',
    uploadedBy: 'Helen Vasquez',
    uploadedAt: 'Apr 03, 2026',
  },
];

/* ──────────────────────────────────────────────────────────── Primary fixtures */

export const DEAL_BRIDGEWATER: DealSeed = {
  id: 'deal-bridgewater',
  name: 'Bridgewater Flats',
  address: '1422 Canal Street, New Orleans, LA 70112',
  market: 'New Orleans, LA',
  assetType: 'Multifamily — 248 units',
  stage: 'dd',
  status: 'on-track',
  financials: {
    price: 31_450_000,
    noi: 2_184_500,
    capRate: 6.95,
    irr: 17.4,
    ltv: 64,
    dscr: 1.42,
  },
  parties: [PARTIES.sponsor, PARTIES.investor, PARTIES.broker, PARTIES.lender],
};

export const DEAL_HARBOR: DealSeed = {
  id: 'deal-harbor',
  name: 'Harbor Point Logistics',
  address: '8800 Seaport Boulevard, Long Beach, CA 90802',
  market: 'Long Beach, CA',
  assetType: 'Industrial — 312,000 SF',
  stage: 'closing',
  status: 'at-risk',
  financials: {
    price: 27_900_000,
    noi: 1_673_400,
    capRate: 6.0,
    irr: 15.8,
    ltv: 58,
    dscr: 1.31,
  },
  parties: [PARTIES.sponsor, PARTIES.lender, PARTIES.attorney, PARTIES.title],
};

export const DEAL_ASPEN: DealSeed = {
  id: 'deal-aspen',
  name: 'Aspen Grove Retail Center',
  address: '215 Foothill Parkway, Boulder, CO 80302',
  market: 'Boulder, CO',
  assetType: 'Retail — 84,500 SF',
  stage: 'underwriting',
  status: 'draft',
  financials: {
    price: 14_275_000,
    noi: 982_600,
    capRate: 6.88,
    irr: 19.2,
    ltv: 61,
    dscr: 1.27,
  },
  parties: [PARTIES.sponsor, PARTIES.broker],
};

export const DEAL_MERIDIAN: DealSeed = {
  id: 'deal-meridian',
  name: 'Meridian Tower Office',
  address: '400 Commerce Avenue, Charlotte, NC 28202',
  market: 'Charlotte, NC',
  assetType: 'Office — 165,000 SF',
  stage: 'closing',
  status: 'blocked',
  financials: {
    price: 38_600_000,
    noi: 2_046_000,
    capRate: 5.3,
    irr: 13.1,
    ltv: 72,
    dscr: 1.21,
  },
  parties: [
    PARTIES.sponsor,
    PARTIES.investor,
    PARTIES.lender,
    PARTIES.attorney,
    PARTIES.title,
  ],
};

export const DEAL_CEDAR: DealSeed = {
  id: 'deal-cedar',
  name: 'Cedar Crossing Storage',
  address: '6710 Old Mill Road, Asheville, NC 28806',
  market: 'Asheville, NC',
  assetType: 'Self-storage — 640 units',
  stage: 'asset-mgmt',
  status: 'closed',
  financials: {
    price: 9_840_000,
    noi: 738_200,
    capRate: 7.5,
    irr: 21.6,
    ltv: 55,
    dscr: 1.55,
  },
  parties: [PARTIES.sponsor, PARTIES.investor],
};

/* ─────────────────────────────────────────────────────────── Edge-case fixtures */

/** Long property name + address — proves truncation/Tooltip behavior. */
export const DEAL_LONG_NAME: DealSeed = {
  id: 'deal-long',
  name: 'The Grand Reserve at Willowbrook Crossing — Phase II North Residences & Garden Townhomes',
  address:
    '17890 Northwest Willowbrook Crossing Parkway, Building C, Suite 2200, Unincorporated Maricopa County, Phoenix, AZ 85001-4477',
  market: 'Phoenix, AZ',
  assetType: 'Mixed-use — 410 residential units + 22,000 SF ground-floor retail',
  stage: 'loi',
  status: 'on-track',
  financials: {
    price: 39_975_000,
    noi: 2_398_500,
    capRate: 6.0,
    irr: 18.7,
    ltv: 68,
    dscr: 1.36,
  },
  parties: ALL_PARTIES,
};

/** Negative NOI — proves negative-tone formatting. */
export const DEAL_NEGATIVE_NOI: DealSeed = {
  id: 'deal-negative',
  name: 'Lakeshore Turnaround Office',
  address: '92 Harborview Lane, Cleveland, OH 44114',
  market: 'Cleveland, OH',
  assetType: 'Office — 88,000 SF (value-add)',
  stage: 'underwriting',
  status: 'at-risk',
  financials: {
    price: 6_120_000,
    noi: -184_300,
    capRate: 0,
    irr: 12.4,
    ltv: 70,
    dscr: 1.2,
  },
  parties: [PARTIES.sponsor, PARTIES.broker],
};

/** Zero/null cap rate + missing financials & parties — proves em-dash, no NaN. */
export const DEAL_MISSING: DealSeed = {
  id: 'deal-missing',
  name: 'Undisclosed Land Parcel',
  address: 'TBD — off-market, location withheld',
  market: 'Austin, TX',
  assetType: 'Land — entitlement pending',
  stage: 'sourcing',
  status: 'draft',
  // All financials intentionally absent except an explicit null cap rate — the
  // patterns must render em-dash, never NaN/$NaN.
  financials: {
    capRate: null,
  },
  parties: [],
};

/** The standard table/deck dataset (no edge cases). */
export const DEALS: DealSeed[] = [
  DEAL_BRIDGEWATER,
  DEAL_HARBOR,
  DEAL_ASPEN,
  DEAL_MERIDIAN,
  DEAL_CEDAR,
];

/** Everything, including edge cases — for exhaustive showcase rows. */
export const DEALS_WITH_EDGE_CASES: DealSeed[] = [
  ...DEALS,
  DEAL_LONG_NAME,
  DEAL_NEGATIVE_NOI,
  DEAL_MISSING,
];
