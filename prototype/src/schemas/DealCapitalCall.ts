import { z } from "zod";

export const DealCapitalCallStatusSchema = z.enum([
  "pending-issue",
  "pending",
  "paid",
  "overdue",
]);
export type DealCapitalCallStatus = z.infer<typeof DealCapitalCallStatusSchema>;

/**
 * DealCapitalCall — a deal-level capital call issued to one or more LPs.
 *
 * Distinct from the per-LP CapitalCall nested inside CapitalCommitment.
 * This is the Sponsor-issued call that fans out to recipientLpIds.
 */
export const DealCapitalCallSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  callNumber: z.number().int().positive(),
  issuedAt: z.string().datetime().optional(),
  dueDate: z.string().datetime(),
  /** Amount per LP (each LP in recipientLpIds owes this amount) */
  amountPerLp: z.number().positive(),
  /** LP party IDs this call is addressed to */
  recipientLpIds: z.array(z.string().uuid()).min(1),
  status: DealCapitalCallStatusSchema,
  paidAt: z.string().datetime().optional(),
  wireReference: z.string().optional(),
  notes: z.string().optional(),
});
export type DealCapitalCall = z.infer<typeof DealCapitalCallSchema>;
