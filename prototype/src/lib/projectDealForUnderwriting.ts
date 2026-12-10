/**
 * projectDealForUnderwriting — Underwriting-stage projection of the Deal graph.
 *
 * A specialised variant of projectDeal() that filters SDA model versions,
 * capital commitments, and party data based on role visibility rules for
 * the Underwriting tab.
 *
 * Components in the underwriting feature module call this function and render
 * what they receive — they never branch on viewer.role directly.
 *
 * See: engineering/rfcs/data-model-rfc.md §5 — Projection
 */
import { type Deal } from '@/schemas/Deal';
import { type Viewer } from '@/schemas/Role';
import { type SDAVersion } from '@/schemas/SDAModel';
import { type CapitalCommitment } from '@/schemas/CapitalCommitment';
import { type Party } from '@/schemas/Party';

// ── Underwriting Projection shape ──────────────────────────────────────────────

export interface UnderwritingProjection {
  id: string;
  name: string;
  acquisitionPrice: number;
  property: Deal['property'];
  parties: Party[];
  /** Filtered SDA model — undefined means "no access" for this role */
  sdaModel: UnderwritingSdaModel | undefined;
  /** Filtered capital commitments */
  capitalCommitments: CapitalCommitment[];
  /** Synthetic LP equity aggregate for roles that can't see individual LP lines */
  lpEquityAggregate?: number;
  /**
   * Whether to render the CapitalWaterfall for this viewer.
   * Sponsor: true (full waterfall).
   * Lender: true (simplified — loan + aggregate equity, no individual LP lines).
   * Broker / LP / Attorney / Title: false.
   */
  showWaterfall: boolean;
  /** Whether the viewer has access to the underwriting tab at all */
  hasAccess: boolean;
  /** Message to display when hasAccess is false */
  noAccessReason?: string;
}

// SDA model shape for underwriting: same as SDAModel but versions are already filtered
export interface UnderwritingSdaModel {
  id: string;
  dealId: string;
  activeVersionNumber: number;
  versions: SDAVersion[];
  /** Whether this viewer can see version history (all versions) */
  showVersionHistory: boolean;
}

// ── Main projection function ───────────────────────────────────────────────────

export function projectDealForUnderwriting(
  deal: Deal,
  viewer: Viewer,
): UnderwritingProjection {
  switch (viewer.role) {
    case 'sponsor': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        property: deal.property,
        parties: deal.parties,
        sdaModel: {
          id: deal.sdaModel.id,
          dealId: deal.sdaModel.dealId,
          activeVersionNumber: deal.sdaModel.activeVersionNumber,
          // Sponsor sees all sponsor-authored versions (not lender internal UW)
          versions: deal.sdaModel.versions.filter((v) => !v.isLenderUnderwriting),
          showVersionHistory: true,
        },
        capitalCommitments: deal.capitalCommitments,
        showWaterfall: true,
        hasAccess: true,
      };
    }

    case 'lender': {
      // Lender sees: latest version only (their own UW or latest sponsor version)
      // + loan detail + aggregate equity (not individual LPs)
      const latestVersion = getLatestVersion(deal.sdaModel.versions);
      const lenderVersions = latestVersion !== undefined ? [latestVersion] : [];

      const lpTotal = deal.capitalCommitments.reduce(
        (sum, c) => sum + c.committedAmount,
        0,
      );

      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        property: deal.property,
        parties: deal.parties.filter((p) => p.role !== 'lp'),
        sdaModel:
          lenderVersions.length > 0
            ? {
                id: deal.sdaModel.id,
                dealId: deal.sdaModel.dealId,
                activeVersionNumber: deal.sdaModel.activeVersionNumber,
                versions: lenderVersions,
                showVersionHistory: false,
              }
            : undefined,
        // Lender sees no individual LP commitments — only aggregate
        capitalCommitments: [],
        lpEquityAggregate: lpTotal,
        showWaterfall: true,
        hasAccess: true,
      };
    }

    case 'broker': {
      // Broker sees simplified SDA (IRR + Equity Multiple only) — no waterfall
      const latestVersion = getLatestVersion(deal.sdaModel.versions);
      const simplifiedVersions: SDAVersion[] = latestVersion !== undefined
        ? [
            {
              ...latestVersion,
              // Strip inputs / assumptions — broker only sees high-level outputs
              outputs: {
                entryCapRate: latestVersion.outputs.entryCapRate,
                exitPrice: latestVersion.outputs.exitPrice,
                leveragedIrr: latestVersion.outputs.leveragedIrr,
                equityMultiple: latestVersion.outputs.equityMultiple,
                // Broker does NOT see DSCR or CashOnCash
                averageCashOnCash: latestVersion.outputs.averageCashOnCash,
                stabilizedDscr: latestVersion.outputs.stabilizedDscr,
              },
            },
          ]
        : [];

      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        property: deal.property,
        parties: deal.parties.filter((p) => p.role !== 'lp'),
        sdaModel:
          simplifiedVersions.length > 0
            ? {
                id: deal.sdaModel.id,
                dealId: deal.sdaModel.dealId,
                activeVersionNumber: deal.sdaModel.activeVersionNumber,
                versions: simplifiedVersions,
                showVersionHistory: false,
              }
            : undefined,
        capitalCommitments: [],
        showWaterfall: false,
        hasAccess: true,
      };
    }

    case 'lp': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        property: deal.property,
        parties: deal.parties.filter(
          (p) => p.role === 'sponsor' || p.id === viewer.partyId,
        ),
        sdaModel: undefined,
        capitalCommitments: deal.capitalCommitments.filter(
          (c) => c.lpPartyId === viewer.partyId,
        ),
        showWaterfall: false,
        hasAccess: false,
        noAccessReason:
          'Underwriting data is not available for LP Investors. Contact your Sponsor for a deal summary.',
      };
    }

    case 'attorney': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        property: deal.property,
        parties: deal.parties.filter((p) => p.role !== 'lp'),
        sdaModel: undefined,
        capitalCommitments: [],
        showWaterfall: false,
        hasAccess: false,
        noAccessReason:
          'Underwriting data is not available for Legal Counsel.',
      };
    }

    case 'title': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        property: deal.property,
        parties: deal.parties.filter((p) => p.role !== 'lp'),
        sdaModel: undefined,
        capitalCommitments: [],
        showWaterfall: false,
        hasAccess: false,
        noAccessReason:
          'Underwriting data is not available for Title.',
      };
    }

    default: {
      // Exhaustive switch guard — new roles cause a compile-time error until handled
      const _exhaustive: never = viewer.role;
      return _exhaustive;
    }
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function getLatestVersion(versions: SDAVersion[]): SDAVersion | undefined {
  if (versions.length === 0) return undefined;
  return [...versions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];
}
