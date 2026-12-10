/**
 * projectDealForClosing — Closing-stage projection of the Deal graph.
 *
 * Role-gating rules (from P10.4 Task 4.6):
 *   - Sponsor/GP: full data on all 4 sections — full checklist, all lender
 *     conditions, full title, all recording milestones. All update flags.
 *   - Attorney: full checklist + title status (full) + lender conditions
 *     (read-only) + recording (read-only).
 *   - Title: title-category checklist items, title status (full, can update),
 *     recording (full, can update), lender conditions (no access).
 *   - Lender: lender-category checklist items, all lender conditions (can
 *     update), title status (summary only), recording (no access).
 *   - Broker: broker-category checklist items only (~1–2 items).
 *   - LP: no access.
 *
 * Components in features/closing/ call this function and render what they
 * receive — they never branch on viewer.role directly.
 */
import { type Deal } from '@/schemas/Deal';
import { type Viewer } from '@/schemas/Role';
import {
  type ClosingChecklistItem,
  type LenderCondition,
  type TitleCommitment,
  type RecordingStatus,
  type ClosingChecklistCategory,
} from '@/schemas/Closing';

// ── Closing Projection shape ──────────────────────────────────────────────────

export interface ClosingProjection {
  id: string;
  name: string;
  acquisitionPrice: number;
  closingDate: string | undefined;
  closingChecklist: ClosingChecklistItem[];
  lenderConditions: LenderCondition[];
  /** undefined means this persona cannot see title data */
  titleCommitment: TitleCommitment | undefined;
  /** undefined means this persona cannot see recording data */
  recordingStatus: RecordingStatus | undefined;
  /** Whether viewer can mark checklist items as done/blocked for items they own */
  canUpdateChecklist: boolean;
  /** Whether viewer can update lender condition status */
  canUpdateConditions: boolean;
  /** Whether viewer can update title commitment / exceptions */
  canUpdateTitle: boolean;
  /** Whether viewer can update recording milestones */
  canUpdateRecording: boolean;
  /** Full Schedule-B exception detail (Title/Attorney) vs summary-only (Sponsor/Lender). */
  showFullExceptions: boolean;
  /** Whether viewer has access to the Closing stage at all */
  hasAccess: boolean;
  noAccessReason?: string;
}

// ── Helper — filter checklist by category ────────────────────────────────────

function filterChecklist(
  items: ClosingChecklistItem[],
  categories: ClosingChecklistCategory[],
): ClosingChecklistItem[] {
  return items.filter((item) => categories.includes(item.category));
}

// ── Main projection function ──────────────────────────────────────────────────

export function projectDealForClosing(
  deal: Deal,
  viewer: Viewer,
): ClosingProjection {
  const closingDate = deal.closingDate;

  switch (viewer.role) {
    case 'sponsor': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        closingDate,
        closingChecklist: deal.closingChecklist,
        lenderConditions: deal.lenderConditions,
        titleCommitment: deal.titleCommitment,
        recordingStatus: deal.recordingStatus,
        canUpdateChecklist: true,
        canUpdateConditions: false,
        canUpdateTitle: false,
        canUpdateRecording: false,
        showFullExceptions: false,
        hasAccess: true,
      };
    }

    case 'attorney': {
      // Full checklist (attorney owns legal items, but sees all for awareness)
      // Full title (can approve exceptions)
      // Lender conditions read-only
      // Recording read-only
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        closingDate,
        closingChecklist: deal.closingChecklist,
        lenderConditions: deal.lenderConditions,
        titleCommitment: deal.titleCommitment,
        recordingStatus: deal.recordingStatus,
        canUpdateChecklist: true,
        canUpdateConditions: false,
        canUpdateTitle: true,
        canUpdateRecording: false,
        showFullExceptions: true,
        hasAccess: true,
      };
    }

    case 'title': {
      // Title-category checklist items + title + recording (full, can update)
      // No lender conditions
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        closingDate,
        closingChecklist: filterChecklist(deal.closingChecklist, ['title']),
        lenderConditions: [],
        titleCommitment: deal.titleCommitment,
        recordingStatus: deal.recordingStatus,
        canUpdateChecklist: true,
        canUpdateConditions: false,
        canUpdateTitle: true,
        canUpdateRecording: true,
        showFullExceptions: true,
        hasAccess: true,
      };
    }

    case 'lender': {
      // Lender-category checklist items
      // All lender conditions (can update)
      // Title commitment summary (object visible but no edit)
      // No recording data
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        closingDate,
        closingChecklist: filterChecklist(deal.closingChecklist, ['lender']),
        lenderConditions: deal.lenderConditions,
        titleCommitment: deal.titleCommitment,
        recordingStatus: undefined,
        canUpdateChecklist: true,
        canUpdateConditions: true,
        canUpdateTitle: false,
        canUpdateRecording: false,
        showFullExceptions: false,
        hasAccess: true,
      };
    }

    case 'broker': {
      // Broker-category checklist items only
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        closingDate,
        closingChecklist: filterChecklist(deal.closingChecklist, ['broker']),
        lenderConditions: [],
        titleCommitment: undefined,
        recordingStatus: undefined,
        canUpdateChecklist: false,
        canUpdateConditions: false,
        canUpdateTitle: false,
        canUpdateRecording: false,
        showFullExceptions: false,
        hasAccess: true,
      };
    }

    case 'lp': {
      return {
        id: deal.id,
        name: deal.name,
        acquisitionPrice: deal.acquisitionPrice,
        closingDate: undefined,
        closingChecklist: [],
        lenderConditions: [],
        titleCommitment: undefined,
        recordingStatus: undefined,
        canUpdateChecklist: false,
        canUpdateConditions: false,
        canUpdateTitle: false,
        canUpdateRecording: false,
        showFullExceptions: false,
        hasAccess: false,
        noAccessReason:
          'LP Investors do not have access to the Closing stage. View your capital call and distribution details in the Investor Portal.',
      };
    }

    default: {
      // Exhaustive switch guard — new roles cause a compile-time error until handled
      const _exhaustive: never = viewer.role;
      return _exhaustive;
    }
  }
}
