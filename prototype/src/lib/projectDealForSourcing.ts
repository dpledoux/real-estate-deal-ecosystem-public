/**
 * projectDealForSourcing — Sourcing-stage projection of the Deal graph.
 *
 * Role-gating rules:
 *   - Sponsor: Full property overview + all financials (cap rate, NOI, value-add,
 *     rent roll, market context, photos). Full OM access.
 *   - Broker: Full property overview (they listed it). Full OM access.
 *   - Others (lender, attorney, title, lp): Property summary only
 *     (address, type, units, asking price, current NOI). No deep analysis.
 *
 * Components in features/sourcing/ call this function and render what they
 * receive — they never branch on viewer.role directly.
 */
import { type Deal } from '@/schemas/Deal';
import { type Viewer } from '@/schemas/Role';
import { type Property, type RentRollEntry, type MarketContext } from '@/schemas/Property';
import { type OfferingMemorandumRef } from '@/schemas/Sourcing';

// ── Sourcing Projection shape ─────────────────────────────────────────────────

export interface SourcingPropertyView {
  /** Full property record always present */
  property: Property;
  /** Computed cap rate: NOI / acquisitionPrice (full view only) */
  capRate: number | undefined;
  /** Rent roll breakdown (full view only) */
  rentRoll: RentRollEntry[];
  /** Value-add narrative (full view only) */
  valueAddDescription: string | undefined;
  /** Market context (full view only) */
  marketContext: MarketContext | undefined;
  /** Photo URLs (full view only) */
  photos: string[];
  /** Whether the viewer has access to full financial analysis */
  isFullView: boolean;
}

export interface SourcingProjection {
  id: string;
  name: string;
  acquisitionPrice: number;
  propertyView: SourcingPropertyView;
  offeringMemorandum: OfferingMemorandumRef | undefined;
  /** Whether this viewer can see the full OM download link */
  canAccessOm: boolean;
  /** Whether viewer has access to value-add analysis */
  hasAccess: boolean;
  noAccessReason?: string;
}

// ── Main projection function ──────────────────────────────────────────────────

export function projectDealForSourcing(
  deal: Deal,
  viewer: Viewer,
): SourcingProjection {
  switch (viewer.role) {
    case 'sponsor': {
      return buildFullView(deal);
    }

    case 'broker': {
      return buildFullView(deal);
    }

    case 'lender':
    case 'attorney':
    case 'title':
    case 'lp': {
      return buildSummaryView(deal);
    }

    default: {
      // Exhaustive switch guard — new roles cause a compile-time error until handled
      const _exhaustive: never = viewer.role;
      return _exhaustive;
    }
  }
}

// ── View builders ─────────────────────────────────────────────────────────────

function buildFullView(deal: Deal): SourcingProjection {
  const { property } = deal;
  const capRate =
    property.currentNoi !== undefined
      ? property.currentNoi / deal.acquisitionPrice
      : undefined;

  return {
    id: deal.id,
    name: deal.name,
    acquisitionPrice: deal.acquisitionPrice,
    propertyView: {
      property,
      capRate,
      rentRoll: property.rentRoll,
      valueAddDescription: property.valueAddDescription,
      marketContext: property.marketContext,
      photos: property.photos,
      isFullView: true,
    },
    offeringMemorandum: deal.offeringMemorandum,
    canAccessOm: true,
    hasAccess: true,
  };
}

function buildSummaryView(deal: Deal): SourcingProjection {
  const { property } = deal;

  return {
    id: deal.id,
    name: deal.name,
    acquisitionPrice: deal.acquisitionPrice,
    propertyView: {
      property,
      capRate: undefined,
      rentRoll: [],
      valueAddDescription: undefined,
      marketContext: undefined,
      photos: [],
      isFullView: false,
    },
    offeringMemorandum: undefined,
    canAccessOm: false,
    hasAccess: true,
    noAccessReason:
      'Detailed financial analysis is only available to the Sponsor and Broker.',
  };
}
