/**
 * projectDeal — single chokepoint for persona-based role-gating.
 *
 * Takes the canonical Deal (full graph, returned by GET /api/deals/:id)
 * and returns a viewer-filtered projection. Components never branch on persona;
 * they only see what projectDeal returns.
 *
 * See: engineering/rfcs/data-model-rfc.md § 5 — Projection
 */
import { type Deal } from '@/schemas/Deal';
import { type Viewer, type Role } from '@/schemas/Role';
import { type Document } from '@/schemas/Document';
import { type Party } from '@/schemas/Party';
import { type CapitalCommitment } from '@/schemas/CapitalCommitment';
import { type SDAModel } from '@/schemas/SDAModel';
import { type AIAgentAction } from '@/schemas/AIAgentAction';
import { type IntegrationState } from '@/schemas/IntegrationState';

// Roles that do NOT see targetEquityRaise
const EQUITY_RAISE_BLOCKED: ReadonlyArray<Role> = ['broker', 'lender', 'attorney', 'title'];

export interface ProjectedDeal {
  id: string;
  name: string;
  status: Deal['status'];
  currentStage: Deal['currentStage'];
  acquisitionPrice: number;
  targetEquityRaise?: number;
  property: Deal['property'];
  parties: Party[];
  documents: Document[];
  tasks: Deal['tasks'];
  capitalCommitments: CapitalCommitment[];
  sdaModel?: SDAModel;
  aiAgentActions: AIAgentAction[];
  integrations?: IntegrationState;
  createdAt: string;
  updatedAt: string;
}

export function projectDeal(deal: Deal, viewer: Viewer): ProjectedDeal {
  const base: Omit<ProjectedDeal, 'targetEquityRaise' | 'sdaModel' | 'integrations'> = {
    id: deal.id,
    name: deal.name,
    status: deal.status,
    currentStage: deal.currentStage,
    acquisitionPrice: deal.acquisitionPrice,
    property: deal.property,
    parties: filterParties(deal.parties, viewer),
    documents: deal.documents.filter((d) => isDocumentVisible(d, viewer)),
    tasks: deal.tasks.filter((t) => t.visibility.includes(viewer.role)),
    capitalCommitments: filterCapitalCommitments(deal.capitalCommitments, viewer),
    aiAgentActions: filterAgentActions(deal.aiAgentActions, deal.documents, viewer),
    createdAt: deal.createdAt,
    updatedAt: deal.updatedAt,
  };

  const projected: ProjectedDeal = { ...base };

  if (!EQUITY_RAISE_BLOCKED.includes(viewer.role)) {
    projected.targetEquityRaise = deal.targetEquityRaise;
  }

  const sdaModel = filterSDAModel(deal.sdaModel, viewer);
  if (sdaModel !== undefined) {
    projected.sdaModel = sdaModel;
  }

  if (viewer.role === 'sponsor') {
    projected.integrations = deal.integrations;
  }

  return projected;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function isDocumentVisible(d: Document, v: Viewer): boolean {
  if (!d.visibility.includes(v.role)) return false;
  if (d.visibleToPartyIds !== undefined && !d.visibleToPartyIds.includes(v.partyId)) return false;
  return true;
}

function filterParties(parties: Party[], viewer: Viewer): Party[] {
  return parties.filter((p) => {
    // LP role: sees only sponsor/co-sponsor and their own Party row
    if (viewer.role === 'lp') {
      return p.role === 'sponsor' || p.id === viewer.partyId;
    }
    // Non-sponsor roles: see everyone except other LPs
    if (viewer.role !== 'sponsor') {
      return p.role !== 'lp';
    }
    // Sponsor sees all parties
    return true;
  });
}

function filterCapitalCommitments(
  commitments: CapitalCommitment[],
  viewer: Viewer,
): CapitalCommitment[] {
  if (viewer.role === 'sponsor') return commitments;
  if (viewer.role === 'lp') {
    return commitments.filter((c) => c.lpPartyId === viewer.partyId);
  }
  return [];
}

function filterSDAModel(sdaModel: SDAModel, viewer: Viewer): SDAModel | undefined {
  if (viewer.role === 'sponsor') return sdaModel;
  if (viewer.role === 'lender') {
    const lenderVersions = sdaModel.versions.filter((v) => v.isLenderUnderwriting);
    if (lenderVersions.length === 0) return undefined;
    return { ...sdaModel, versions: lenderVersions };
  }
  return undefined;
}

function filterAgentActions(
  actions: AIAgentAction[],
  documents: Document[],
  viewer: Viewer,
): AIAgentAction[] {
  if (viewer.role === 'sponsor') return actions;
  // Non-sponsor: only actions whose outputDocumentIds include a document visible to viewer
  const visibleDocIds = new Set(
    documents
      .filter((d) => isDocumentVisible(d, viewer))
      .map((d) => d.id),
  );
  return actions.filter((a) =>
    a.outputDocumentIds.some((id) => visibleDocIds.has(id)),
  );
}
