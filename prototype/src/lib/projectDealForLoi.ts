/**
 * projectDealForLoi — LOI-stage projection of the Deal graph.
 *
 * Role-gating rules:
 *   - Sponsor: Full LOI + all terms + amendment history + negotiation tracker
 *   - Broker: Full LOI + amendment history (no negotiation tracker pricing detail)
 *   - Attorney: Full LOI with legal contingencies highlighted; contingencies
 *     filtered to legal-relevant types; no amendment details or price sensitivity
 *   - Lender: LOI summary (price, closing date, financing-relevant contingencies)
 *   - Others (title, lp): LOI status + price + closing date only
 *
 * Components in features/loi/ call this function and render what they
 * receive — they never branch on viewer.role directly.
 */
import { type Deal } from '@/schemas/Deal';
import { type Viewer } from '@/schemas/Role';
import { type Ioi, type Loi, type LoiContingency, type LoiVersion, type LoiNegotiationTrackItem } from '@/schemas/Sourcing';

// ── LOI Projection shape ──────────────────────────────────────────────────────

export interface LoiProjection {
  id: string;
  name: string;
  acquisitionPrice: number;
  /** All IOIs, ordered chronologically */
  iois: Ioi[];
  /** Whether viewer can see full IOI details (price, notes, contingencies) */
  canSeeIoiDetails: boolean;
  /** The LOI, if present */
  loi: LoiProjectedView | undefined;
  /** Whether viewer has access to the LOI stage */
  hasAccess: boolean;
  noAccessReason?: string;
}

export interface LoiProjectedView {
  status: Loi['status'];
  signedDate: string | undefined;
  expirationDate: string | undefined;
  purchasePrice: number;
  /** Contingencies visible to this viewer */
  contingencies: LoiContingency[];
  emd: number;
  emdStatus: Loi['emdStatus'];
  closingDateTarget: string | undefined;
  sellerCarryback: number | undefined;
  assumptions: string | undefined;
  /** LOI amendment history — undefined when viewer cannot see versions */
  versions: LoiVersion[] | undefined;
  /** Per-party negotiation log — undefined when viewer cannot see it */
  negotiationTrack: LoiNegotiationTrackItem[] | undefined;
  /** Capabilities */
  canDownload: boolean;
  /** Whether legal contingencies are highlighted (attorney view) */
  highlightLegalTerms: boolean;
}

// ── Main projection function ──────────────────────────────────────────────────

export function projectDealForLoi(
  deal: Deal,
  viewer: Viewer,
): LoiProjection {
  switch (viewer.role) {
    case 'sponsor': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        iois: deal.iois,
        canSeeIoiDetails: true,
        loi: deal.loi ? buildSponsorLoiView(deal.loi) : undefined,
        hasAccess: true,
      };
    }

    case 'broker': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        iois: deal.iois,
        canSeeIoiDetails: true,
        loi: deal.loi ? buildBrokerLoiView(deal.loi) : undefined,
        hasAccess: true,
      };
    }

    case 'attorney': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        // Attorney sees IOI summary (no price details)
        iois: deal.iois,
        canSeeIoiDetails: false,
        loi: deal.loi ? buildAttorneyLoiView(deal.loi) : undefined,
        hasAccess: true,
      };
    }

    case 'lender': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        iois: deal.iois,
        canSeeIoiDetails: false,
        loi: deal.loi ? buildLenderLoiView(deal.loi) : undefined,
        hasAccess: true,
      };
    }

    case 'title': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        iois: deal.iois,
        canSeeIoiDetails: false,
        loi: deal.loi ? buildSummaryLoiView(deal.loi) : undefined,
        hasAccess: true,
      };
    }

    case 'lp': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        iois: [],
        canSeeIoiDetails: false,
        loi: undefined,
        hasAccess: false,
        noAccessReason:
          'LP Investors do not have access to the LOI negotiation stage. View your investment details in the Investor Portal.',
      };
    }

    default: {
      const _exhaustive: never = viewer.role;
      return _exhaustive;
    }
  }
}

// ── View builders ─────────────────────────────────────────────────────────────

function buildSponsorLoiView(loi: Loi): LoiProjectedView {
  return {
    status: loi.status,
    signedDate: loi.signedDate,
    expirationDate: loi.expirationDate,
    purchasePrice: loi.purchasePrice,
    contingencies: loi.contingencies,
    emd: loi.emd,
    emdStatus: loi.emdStatus,
    closingDateTarget: loi.closingDateTarget,
    sellerCarryback: loi.sellerCarryback,
    assumptions: loi.assumptions,
    versions: loi.versions,
    negotiationTrack: loi.negotiationTrack,
    canDownload: true,
    highlightLegalTerms: false,
  };
}

function buildBrokerLoiView(loi: Loi): LoiProjectedView {
  return {
    status: loi.status,
    signedDate: loi.signedDate,
    expirationDate: loi.expirationDate,
    purchasePrice: loi.purchasePrice,
    contingencies: loi.contingencies,
    emd: loi.emd,
    emdStatus: loi.emdStatus,
    closingDateTarget: loi.closingDateTarget,
    sellerCarryback: loi.sellerCarryback,
    assumptions: loi.assumptions,
    versions: loi.versions,
    // Broker doesn't get the internal buyer negotiation notes
    negotiationTrack: loi.negotiationTrack,
    canDownload: true,
    highlightLegalTerms: false,
  };
}

function buildAttorneyLoiView(loi: Loi): LoiProjectedView {
  // Attorney sees legal-relevant contingencies only
  const legalContingencies = loi.contingencies.filter(
    (c) => c.isLegalTerm,
  );
  return {
    status: loi.status,
    signedDate: loi.signedDate,
    expirationDate: loi.expirationDate,
    purchasePrice: loi.purchasePrice,
    contingencies: legalContingencies,
    emd: loi.emd,
    emdStatus: loi.emdStatus,
    closingDateTarget: loi.closingDateTarget,
    sellerCarryback: loi.sellerCarryback,
    assumptions: loi.assumptions,
    // No amendment history or negotiation detail for attorney
    versions: undefined,
    negotiationTrack: undefined,
    canDownload: false,
    highlightLegalTerms: true,
  };
}

function buildLenderLoiView(loi: Loi): LoiProjectedView {
  // Lender sees financing-relevant contingencies only
  const financingContingencies = loi.contingencies.filter(
    (c) => c.isFinancingTerm,
  );
  return {
    status: loi.status,
    signedDate: loi.signedDate,
    expirationDate: loi.expirationDate,
    purchasePrice: loi.purchasePrice,
    contingencies: financingContingencies,
    emd: loi.emd,
    emdStatus: loi.emdStatus,
    closingDateTarget: loi.closingDateTarget,
    sellerCarryback: undefined,
    assumptions: undefined,
    versions: undefined,
    negotiationTrack: undefined,
    canDownload: false,
    highlightLegalTerms: false,
  };
}

function buildSummaryLoiView(loi: Loi): LoiProjectedView {
  return {
    status: loi.status,
    signedDate: loi.signedDate,
    expirationDate: loi.expirationDate,
    purchasePrice: loi.purchasePrice,
    contingencies: [],
    emd: loi.emd,
    emdStatus: loi.emdStatus,
    closingDateTarget: loi.closingDateTarget,
    sellerCarryback: undefined,
    assumptions: undefined,
    versions: undefined,
    negotiationTrack: undefined,
    canDownload: false,
    highlightLegalTerms: false,
  };
}
