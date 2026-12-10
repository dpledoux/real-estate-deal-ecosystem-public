import { z } from "zod";

export const CommitmentStatusSchema = z.enum([
  "not-contacted", "pitched", "soft-circle", "hard-commit",
  "subscription-signed", "funded", "withdrawn",
]);
export type CommitmentStatus = z.infer<typeof CommitmentStatusSchema>;

export const KycStatusSchema = z.enum([
  "todo", "in-review", "passed", "rejected",
]);
export type KycStatus = z.infer<typeof KycStatusSchema>;

export const CapitalCallSchema = z.object({
  id: z.string().uuid(),
  callDate: z.string().datetime(),
  amount: z.number().positive(),
  dueDate: z.string().datetime(),
  fundedAt: z.string().datetime().optional(),
  wireConfirmation: z.string().optional(),
});
export type CapitalCall = z.infer<typeof CapitalCallSchema>;

export const CapitalDistributionSchema = z.object({
  id: z.string().uuid(),
  distributionDate: z.string().datetime(),
  amount: z.number().positive(),
  type: z.enum(["preferred-return", "return-of-capital", "promote", "sale-proceeds"]),
  wireConfirmation: z.string().optional(),
});
export type CapitalDistribution = z.infer<typeof CapitalDistributionSchema>;

export const CapitalCommitmentSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  lpPartyId: z.string().uuid(),
  committedAmount: z.number().positive(),
  status: CommitmentStatusSchema,
  kycStatus: KycStatusSchema,
  kycExternalRef: z.string().optional(),
  pitchedAt: z.string().datetime().optional(),
  softCircledAt: z.string().datetime().optional(),
  hardCommittedAt: z.string().datetime().optional(),
  subscriptionSignedAt: z.string().datetime().optional(),
  fundedAt: z.string().datetime().optional(),
  capitalCalls: z.array(CapitalCallSchema).default([]),
  distributions: z.array(CapitalDistributionSchema).default([]),
  k1DocumentIds: z.array(z.string().uuid()).default([]),
});
export type CapitalCommitment = z.infer<typeof CapitalCommitmentSchema>;
