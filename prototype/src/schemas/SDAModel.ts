import { z } from "zod";

export const SDAScenarioSchema = z.enum(["base", "bull", "bear"]);
export type SDAScenario = z.infer<typeof SDAScenarioSchema>;

export const SDAInputsSchema = z.object({
  acquisitionPrice: z.number().positive(),
  units: z.number().int().positive(),
  asIsNoi: z.number(),
  stabilizedNoi: z.number(),
  exitCapRate: z.number().min(0).max(1),
  ltvPct: z.number().min(0).max(1),
  interestRatePct: z.number().min(0).max(1),
  amortYears: z.number().int().positive(),
  termYears: z.number().int().positive(),
  preferredReturnPct: z.number().min(0).max(1),
  promotePct: z.number().min(0).max(1),
  holdYears: z.number().int().positive(),
  vacancyPct: z.number().min(0).max(1),
  /**
   * Upfront capex budget included in the initial capital raise.
   * Value-add capex funded from post-close cash flow should be 0 here.
   * Optional — defaults to 0 when not provided.
   */
  capexBudget: z.number().min(0).default(0),
});
export type SDAInputs = z.infer<typeof SDAInputsSchema>;

export const SDAOutputsSchema = z.object({
  entryCapRate: z.number(),
  exitPrice: z.number(),
  leveragedIrr: z.number(),
  equityMultiple: z.number(),
  averageCashOnCash: z.number(),
  stabilizedDscr: z.number(),
});
export type SDAOutputs = z.infer<typeof SDAOutputsSchema>;

export const SDAVersionSchema = z.object({
  versionNumber: z.number().int().positive(),
  scenario: SDAScenarioSchema,
  createdAt: z.string().datetime(),
  createdByPartyId: z.string().uuid(),
  notes: z.string().optional(),
  inputs: SDAInputsSchema,
  outputs: SDAOutputsSchema,
  isLenderUnderwriting: z.boolean().default(false),
});
export type SDAVersion = z.infer<typeof SDAVersionSchema>;

export const SDAModelSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  activeVersionNumber: z.number().int().positive(),
  versions: z.array(SDAVersionSchema).min(1),
});
export type SDAModel = z.infer<typeof SDAModelSchema>;
