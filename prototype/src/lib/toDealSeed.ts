import {
  type DealSeed,
  type DealStageId,
  type PersonaId,
} from '@rede/design-system';
import { type Stage } from '@/schemas/Document';
import { type Role } from '@/schemas/Role';
import { type ProjectedDeal } from '@/lib/projectDeal';
import { toDsStatus } from '@/lib/dealStatusAdapter';

// prototype "exit" has no DS equivalent; nearest is "asset-mgmt"
const STAGE_MAP: Record<Stage, DealStageId> = {
  sourcing: 'sourcing',
  loi: 'loi',
  dd: 'dd',
  closing: 'closing',
  'asset-mgmt': 'asset-mgmt',
  exit: 'asset-mgmt',
} as const;

const PROPERTY_TYPE_LABEL: Record<string, string> = {
  multifamily: 'Multifamily',
  office: 'Office',
  retail: 'Retail',
  industrial: 'Industrial',
  'mixed-use': 'Mixed-Use',
};

// prototype Role "lp" maps to DS PersonaId "investor"
function toDsPersona(role: Role): PersonaId {
  return role === 'lp' ? 'investor' : (role as PersonaId);
}

/**
 * Maps a prototype ProjectedDeal + its raw currentStage to the DS DealSeed
 * shape consumed by DealsDataTable, DealSummaryCard, and similar DS patterns.
 *
 * KPIs (cap rate, IRR, DSCR) come from the active SDA model version — undefined
 * when the viewer's projection omits the model (non-sponsor/non-lender roles).
 */
export function toDealSeed(deal: ProjectedDeal, stage: Stage): DealSeed {
  const activeVersion = deal.sdaModel?.versions.find(
    (v) => v.versionNumber === deal.sdaModel?.activeVersionNumber,
  );

  return {
    id: deal.id,
    name: deal.name,
    address: `${deal.property.addressLine1}, ${deal.property.city}, ${deal.property.state}`,
    market: `${deal.property.city}, ${deal.property.state}`,
    assetType: PROPERTY_TYPE_LABEL[deal.property.propertyType] ?? deal.property.propertyType,
    stage: STAGE_MAP[stage],
    status: toDsStatus(deal.status),
    financials: {
      price: deal.acquisitionPrice,
      // capRate uses null (per DealFinancials type) when no active SDA version
      capRate: activeVersion != null ? activeVersion.outputs.entryCapRate * 100 : null,
      // irr/dscr are optional-only (no null); omit rather than set to undefined
      ...(activeVersion != null
        ? {
            irr: activeVersion.outputs.leveragedIrr * 100,
            dscr: activeVersion.outputs.stabilizedDscr,
          }
        : {}),
    },
    parties: deal.parties.map((p) => ({
      id: p.id,
      name: p.personName,
      firm: p.firmName,
      persona: toDsPersona(p.role),
    })),
  };
}
