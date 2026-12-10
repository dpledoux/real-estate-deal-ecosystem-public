/**
 * projectDealForDd — DD-stage projection of the Deal graph.
 *
 * A specialised variant of projectDeal() that applies the DD visibility
 * matrix defined in engineering/rfcs/data-model-rfc.md §5.
 *
 * Components in the DD feature module call this function and render what
 * they receive — they never branch on viewer.role directly.
 */
import { type Deal } from '@/schemas/Deal';
import { type Viewer } from '@/schemas/Role';
import { type Document } from '@/schemas/Document';
import { type Task } from '@/schemas/Task';

// ── DD Visibility matrix ──────────────────────────────────────────────────────
// Source of truth: engineering/rfcs/data-model-rfc.md §5

export interface DdProjection {
  id: string;
  name: string;
  status: Deal['status'];
  currentStage: Deal['currentStage'];
  acquisitionPrice: number;
  property: Deal['property'];
  parties: Deal['parties'];
  documents: Document[];
  tasks: Task[];
}

export function projectDealForDd(deal: Deal, viewer: Viewer): DdProjection {
  const base: Omit<DdProjection, 'documents' | 'tasks'> = {
    id: deal.id,
    name: deal.name,
    status: deal.status,
    currentStage: deal.currentStage,
    acquisitionPrice: deal.acquisitionPrice,
    property: deal.property,
    parties: filterPartiesForDd(deal.parties, viewer),
  };

  const documents = filterDocumentsForDd(deal.documents, viewer);
  const tasks = filterTasksForDd(deal.tasks, viewer);

  return { ...base, documents, tasks };
}

// ── Document filtering ────────────────────────────────────────────────────────

function filterDocumentsForDd(docs: Document[], viewer: Viewer): Document[] {
  switch (viewer.role) {
    case 'sponsor':
      // Full access — see all 13 docs
      return docs;

    case 'lp':
      // LPs are not DD parties — empty vault in DD view
      return [];

    case 'broker':
    case 'lender':
    case 'attorney':
    case 'title':
      // Filter by the visibility array already encoded on each document
      return docs.filter((d) => d.visibility.includes(viewer.role));

    default: {
      // Exhaustive switch guard
      const _exhaustive: never = viewer.role;
      return _exhaustive;
    }
  }
}

// ── Task filtering ────────────────────────────────────────────────────────────

function filterTasksForDd(tasks: Task[], viewer: Viewer): Task[] {
  switch (viewer.role) {
    case 'sponsor':
      // Full access — see all 6 tasks
      return tasks;

    case 'lp':
      // LPs see no DD tasks
      return [];

    case 'broker':
    case 'lender':
    case 'attorney':
    case 'title':
      return tasks.filter((t) => t.visibility.includes(viewer.role));

    default: {
      const _exhaustive: never = viewer.role;
      return _exhaustive;
    }
  }
}

// ── Party filtering ───────────────────────────────────────────────────────────

function filterPartiesForDd(
  parties: Deal['parties'],
  viewer: Viewer,
): Deal['parties'] {
  switch (viewer.role) {
    case 'sponsor':
      return parties;

    case 'lp':
      // LP sees sponsor + own row
      return parties.filter(
        (p) => p.role === 'sponsor' || p.id === viewer.partyId,
      );

    case 'broker':
    case 'lender':
    case 'attorney':
    case 'title':
      // Non-sponsor, non-LP: see everyone except other LPs
      return parties.filter((p) => p.role !== 'lp');

    default: {
      const _exhaustive: never = viewer.role;
      return _exhaustive;
    }
  }
}
