/**
 * projectDealForAMExit — Asset Management + Exit stage projection.
 *
 * Role-gating rules:
 *   Sponsor: full data — all 12 months of NOI, all covenant reports, full exit
 *            strategy, full distribution history
 *   LP:      summary view — YTD NOI total, latest DSCR, next distribution
 *            status only. No individual month breakdown.
 *   Broker / Lender / Attorney / Title: no access
 *
 * Components in features/am-exit/ call this function and render what they
 * receive — they never branch on viewer.role directly.
 */
import { type Deal } from '@/schemas/Deal';
import { type Viewer } from '@/schemas/Role';
import {
  type NOIRecord,
  type CovenantReport,
  type ExitStrategy,
  type Distribution,
} from '@/schemas/AssetManagement';

// ── LP summary view ───────────────────────────────────────────────────────────

export interface LpAMSummary {
  ytdNoi: number;
  latestDscr: number;
  nextDistributionStatus: string;
}

// ── Projection shape ──────────────────────────────────────────────────────────

export interface AMExitProjection {
  id: string;
  name: string;
  /** Whether viewer has access to any AM/Exit data */
  hasAccess: boolean;
  noAccessReason?: string;
  /** Full NOI records — sponsor only; undefined for others */
  noiRecords: NOIRecord[] | undefined;
  /** Covenant reports — sponsor only; undefined for others */
  covenantReports: CovenantReport[] | undefined;
  /** Exit strategy — sponsor only; undefined for others */
  exitStrategy: ExitStrategy | undefined;
  /** Full distribution list — sponsor only; undefined for others */
  distributions: Distribution[] | undefined;
  /** LP summary view — LP role only; undefined for sponsor/others */
  lpSummary: LpAMSummary | undefined;
  /** Whether viewer can see exit strategy details */
  canSeeExitDetails: boolean;
  /** Whether viewer can see full covenant reports */
  canSeeCovenantReports: boolean;
  /** Whether viewer can see full distribution ledger */
  canSeeDistributions: boolean;
}

// ── Main projection function ──────────────────────────────────────────────────

export function projectDealForAMExit(
  deal: Deal,
  viewer: Viewer,
): AMExitProjection {
  switch (viewer.role) {
    case 'sponsor': {
      return buildSponsorView(deal);
    }

    case 'lp': {
      return buildLpView(deal);
    }

    case 'broker':
    case 'lender':
    case 'attorney':
    case 'title': {
      return {
        id: deal.id,
        name: deal.name,
        hasAccess: false,
        noAccessReason:
          `${capitalize(viewer.role)}s do not have access to the Asset Management stage. This section is for Sponsors and LP Investors only.`,
        noiRecords: undefined,
        covenantReports: undefined,
        exitStrategy: undefined,
        distributions: undefined,
        lpSummary: undefined,
        canSeeExitDetails: false,
        canSeeCovenantReports: false,
        canSeeDistributions: false,
      };
    }

    default: {
      // Exhaustive switch guard
      const _exhaustive: never = viewer.role;
      return _exhaustive;
    }
  }
}

// ── View builders ─────────────────────────────────────────────────────────────

function buildSponsorView(deal: Deal): AMExitProjection {
  const am = deal.assetManagement;
  return {
    id: deal.id,
    name: deal.name,
    hasAccess: true,
    noiRecords: am?.noiRecords ?? [],
    covenantReports: am?.covenantReports ?? [],
    exitStrategy: am?.exitStrategy,
    distributions: am?.distributions ?? [],
    lpSummary: undefined,
    canSeeExitDetails: true,
    canSeeCovenantReports: true,
    canSeeDistributions: true,
  };
}

function buildLpView(deal: Deal): AMExitProjection {
  const am = deal.assetManagement;
  if (!am) {
    return {
      id: deal.id,
      name: deal.name,
      hasAccess: false,
      noAccessReason: 'Asset management data is not yet available for this deal.',
      noiRecords: undefined,
      covenantReports: undefined,
      exitStrategy: undefined,
      distributions: undefined,
      lpSummary: undefined,
      canSeeExitDetails: false,
      canSeeCovenantReports: false,
      canSeeDistributions: false,
    };
  }

  // YTD NOI: sum of all actual NOI records
  const ytdNoi = am.noiRecords.reduce((sum, r) => sum + r.actualNoi, 0);

  // Latest DSCR from the most recent covenant report
  const latestReport = [...am.covenantReports].sort(
    (a, b) => new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime(),
  )[0];
  const latestDscr = latestReport?.dscr ?? 0;

  // Next distribution: first projected or most recent paid
  const nextDistribution = am.distributions.find((d) => d.status === 'projected');
  const nextDistributionStatus = nextDistribution
    ? `${nextDistribution.period}: Projected $${nextDistribution.amountPerLp.toLocaleString()}`
    : 'Pending';

  return {
    id: deal.id,
    name: deal.name,
    hasAccess: true,
    noiRecords: undefined,         // LP does not see monthly breakdown
    covenantReports: undefined,    // LP does not see full covenant reports
    exitStrategy: undefined,       // LP does not see exit strategy details
    distributions: am.distributions,  // LP sees their own distribution history
    lpSummary: {
      ytdNoi,
      latestDscr,
      nextDistributionStatus,
    },
    canSeeExitDetails: false,
    canSeeCovenantReports: false,
    canSeeDistributions: true,
  };
}

// ── Utility ───────────────────────────────────────────────────────────────────

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
