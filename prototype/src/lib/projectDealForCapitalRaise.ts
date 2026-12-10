/**
 * projectDealForCapitalRaise — Capital Raise surface projection of the Deal graph.
 *
 * Role-gating rules:
 *   - Sponsor/GP: full access to all capital commitments, all capital calls,
 *     all offering documents. Can upload and manage.
 *   - LP Investor: only their own commitment row, their capital calls
 *     (filtered by recipientLpIds), all offering documents (read-only).
 *   - Broker / Lender / Attorney / Title: no access.
 *
 * Components in capital-raise/ call this function and render what they receive.
 * They never branch on viewer.role directly.
 *
 * See: engineering/rfcs/data-model-rfc.md §5 — Projection
 */
import { type Deal } from '@/schemas/Deal';
import { type Viewer } from '@/schemas/Role';
import { type CapitalCommitment } from '@/schemas/CapitalCommitment';
import { type DealCapitalCall } from '@/schemas/DealCapitalCall';
import { type OfferingDocument } from '@/schemas/OfferingDocument';
import { type Party } from '@/schemas/Party';

// ── Capital Raise Projection shape ───────────────────────────────────────────

export interface CapitalRaiseProjection {
  id: string;
  name: string;
  acquisitionPrice: number;
  targetEquityRaise: number;
  property: Deal['property'];
  parties: Party[];
  capitalCommitments: CapitalCommitment[];
  dealCapitalCalls: DealCapitalCall[];
  offeringDocuments: OfferingDocument[];
  /** Whether this viewer can see all LP commitments (Sponsor only) */
  canSeeFullLedger: boolean;
  /** Whether this viewer can perform Sponsor actions (upload, issue calls, mark paid) */
  canSponsorAct: boolean;
  /** Whether this viewer can perform LP actions (pay, e-sign) */
  canLpAct: boolean;
  /** Whether the viewer has access to the Capital Raise surface at all */
  hasAccess: boolean;
  /** Message to display when hasAccess is false */
  noAccessReason?: string;
}

// ── Main projection function ──────────────────────────────────────────────────

export function projectDealForCapitalRaise(
  deal: Deal,
  viewer: Viewer,
): CapitalRaiseProjection {
  switch (viewer.role) {
    case 'sponsor': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        targetEquityRaise: deal.targetEquityRaise,
        property: deal.property,
        parties: deal.parties,
        capitalCommitments: deal.capitalCommitments,
        dealCapitalCalls: deal.dealCapitalCalls,
        offeringDocuments: deal.offeringDocuments,
        canSeeFullLedger: true,
        canSponsorAct: true,
        canLpAct: false,
        hasAccess: true,
      };
    }

    case 'lp': {
      const myCommitments = deal.capitalCommitments.filter(
        (c) => c.lpPartyId === viewer.partyId,
      );
      const myCalls = deal.dealCapitalCalls.filter((c) =>
        c.recipientLpIds.includes(viewer.partyId),
      );
      // LPs see current-version offering docs only
      const currentDocs = deal.offeringDocuments.filter((d) => d.isCurrentVersion);

      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        targetEquityRaise: deal.targetEquityRaise,
        property: deal.property,
        parties: deal.parties.filter(
          (p) => p.role === 'sponsor' || p.id === viewer.partyId,
        ),
        capitalCommitments: myCommitments,
        dealCapitalCalls: myCalls,
        offeringDocuments: currentDocs,
        canSeeFullLedger: false,
        canSponsorAct: false,
        canLpAct: true,
        hasAccess: true,
      };
    }

    case 'broker':
    case 'lender':
    case 'attorney':
    case 'title': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        targetEquityRaise: deal.targetEquityRaise,
        property: deal.property,
        parties: [],
        capitalCommitments: [],
        dealCapitalCalls: [],
        offeringDocuments: [],
        canSeeFullLedger: false,
        canSponsorAct: false,
        canLpAct: false,
        hasAccess: false,
        noAccessReason:
          'Capital Raise information is only available to Sponsors and LP Investors.',
      };
    }

    default: {
      // Exhaustive switch guard — new roles cause a compile-time error until handled
      const _exhaustive: never = viewer.role;
      return _exhaustive;
    }
  }
}
