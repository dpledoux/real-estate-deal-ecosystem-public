/**
 * projectDealForSourceLOI — Combined Sourcing + LOI stage projection.
 *
 * Unifies the sourcing and LOI projections into a single shape for the
 * SourcingLOIStage tabbed page. Reuses the gating logic from the individual
 * projectors but returns a unified result so the page component only calls
 * one function.
 *
 * Persona gating:
 *   Sponsor: full sourcing view + full LOI (all terms, negotiation tracker)
 *   Broker:  full sourcing view + LOI (all terms, amendment history)
 *   Lender:  summary sourcing + financing-relevant LOI terms only
 *   Attorney: summary sourcing + legal LOI terms only
 *   Title:  summary sourcing + LOI status/price/closing only
 *   LP:     summary sourcing only; LOI access blocked
 */
import { type Deal } from '@/schemas/Deal';
import { type Viewer } from '@/schemas/Role';
import {
  projectDealForSourcing,
  type SourcingProjection,
} from './projectDealForSourcing';
import {
  projectDealForLoi,
  type LoiProjection,
} from './projectDealForLoi';

// ── Combined projection shape ─────────────────────────────────────────────────

export interface SourceLOIProjection {
  sourcing: SourcingProjection;
  loi: LoiProjection;
}

// ── Main projection function ──────────────────────────────────────────────────

export function projectDealForSourceLOI(
  deal: Deal,
  viewer: Viewer,
): SourceLOIProjection {
  const sourcing = projectDealForSourcing(deal, viewer);
  const loi = projectDealForLoi(deal, viewer);
  return { sourcing, loi };
}
