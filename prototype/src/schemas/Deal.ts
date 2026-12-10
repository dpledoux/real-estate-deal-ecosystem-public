import { z } from "zod";
import { PropertySchema } from "./Property";
import { PartySchema } from "./Party";
import { DocumentSchema, StageSchema } from "./Document";
import { TaskSchema } from "./Task";
import { CapitalCommitmentSchema } from "./CapitalCommitment";
import { SDAModelSchema } from "./SDAModel";
import { AIAgentActionSchema } from "./AIAgentAction";
import { IntegrationStateSchema } from "./IntegrationState";
import { OfferingDocumentSchema } from "./OfferingDocument";
import { DealCapitalCallSchema } from "./DealCapitalCall";
import {
  ClosingChecklistItemSchema,
  LenderConditionSchema,
  TitleCommitmentSchema,
  RecordingStatusSchema,
} from "./Closing";
import { IoiSchema, LoiSchema, OfferingMemorandumRefSchema } from "./Sourcing";
import { AssetManagementDataSchema } from "./AssetManagement";

export const DealStatusSchema = z.enum([
  "live", "closed-won", "closed-lost", "on-hold",
]);
export type DealStatus = z.infer<typeof DealStatusSchema>;

export const DealSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  status: DealStatusSchema,
  currentStage: StageSchema,
  acquisitionPrice: z.number().positive(),
  targetEquityRaise: z.number().nonnegative(),
  property: PropertySchema,
  parties: z.array(PartySchema).min(1),
  documents: z.array(DocumentSchema).default([]),
  tasks: z.array(TaskSchema).default([]),
  capitalCommitments: z.array(CapitalCommitmentSchema).default([]),
  /** Deal-level capital calls issued by Sponsor to LPs */
  dealCapitalCalls: z.array(DealCapitalCallSchema).default([]),
  /** Offering documents (PPM, subscription agreement, etc.) for LP review */
  offeringDocuments: z.array(OfferingDocumentSchema).default([]),
  sdaModel: SDAModelSchema,
  aiAgentActions: z.array(AIAgentActionSchema).default([]),
  integrations: IntegrationStateSchema,
  /** Closing stage data — present once deal enters closing stage */
  closingChecklist: z.array(ClosingChecklistItemSchema).default([]),
  lenderConditions: z.array(LenderConditionSchema).default([]),
  titleCommitment: TitleCommitmentSchema.optional(),
  recordingStatus: RecordingStatusSchema.optional(),
  /** Target closing date ISO string */
  closingDate: z.string().datetime().optional(),
  // ── Sourcing / LOI stage data ──────────────────────────────────────────────
  /** Indications of interest submitted by buyers — in chronological order */
  iois: z.array(IoiSchema).default([]),
  /** The Letter of Intent for this deal (present once LOI stage begins) */
  loi: LoiSchema.optional(),
  /** Reference to the offering memorandum document */
  offeringMemorandum: OfferingMemorandumRefSchema.optional(),
  // ── Asset Management + Exit stage data ────────────────────────────────────
  /** Present once deal has entered the asset management phase */
  assetManagement: AssetManagementDataSchema.optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Deal = z.infer<typeof DealSchema>;
