/**
 * Asset Management + Exit stage schemas.
 *
 * Covers:
 *   - Monthly NOI actuals vs. budget (NOIRecord)
 *   - Quarterly lender covenant reports (CovenantReport)
 *   - Exit strategy (ExitStrategy)
 *   - LP Distributions (Distribution)
 */
import { z } from 'zod';

// ── NOI record — one month's actuals vs. budget ───────────────────────────────

export const NOIRecordSchema = z.object({
  /** ISO month string: "2027-01" */
  month: z.string().regex(/^\d{4}-\d{2}$/),
  budgetNoi: z.number(),
  actualNoi: z.number(),
  /** Variance as a decimal: 0.05 = 5% above budget; -0.03 = 3% below */
  variancePct: z.number(),
});
export type NOIRecord = z.infer<typeof NOIRecordSchema>;

// ── Covenant status ───────────────────────────────────────────────────────────

export const CovenantStatusSchema = z.enum([
  'on-track',
  'warning',
  'default',
]);
export type CovenantStatus = z.infer<typeof CovenantStatusSchema>;

// ── Quarterly covenant report ─────────────────────────────────────────────────

export const CovenantReportSchema = z.object({
  id: z.string().uuid(),
  /** Quarter label: "Q1 2027" */
  period: z.string(),
  reportedAt: z.string().datetime(),
  dscr: z.number().positive(),
  /** Loan-to-value as a decimal: 0.63 = 63% */
  ltv: z.number().positive(),
  /** Annualized debt service in dollars */
  debtService: z.number().positive(),
  /** Trailing NOI used for DSCR calculation */
  trailingNoi: z.number().positive(),
  status: CovenantStatusSchema,
});
export type CovenantReport = z.infer<typeof CovenantReportSchema>;

// ── Exit strategy type ────────────────────────────────────────────────────────

export const ExitStrategyTypeSchema = z.enum(['sale', 'refinance']);
export type ExitStrategyType = z.infer<typeof ExitStrategyTypeSchema>;

// ── Exit strategy ─────────────────────────────────────────────────────────────

export const ExitStrategySchema = z.object({
  selectedStrategy: ExitStrategyTypeSchema,
  /** ISO date string for target exit date */
  targetExitDate: z.string().datetime(),
  /** Projected exit cap rate as a decimal */
  exitCapRate: z.number().positive(),
  /** Projected exit price in dollars */
  projectedExitPrice: z.number().positive(),
  notes: z.string().optional(),
});
export type ExitStrategy = z.infer<typeof ExitStrategySchema>;

// ── LP distribution ───────────────────────────────────────────────────────────

export const DistributionStatusSchema = z.enum([
  'projected',
  'approved',
  'paid',
]);
export type DistributionStatus = z.infer<typeof DistributionStatusSchema>;

export const DistributionSchema = z.object({
  id: z.string().uuid(),
  /** Quarter label: "Q1 2028" */
  period: z.string(),
  /** ISO date the distribution was paid (or projected to be paid) */
  distributionDate: z.string().datetime(),
  /** Amount paid per LP (each investor receives this amount) */
  amountPerLp: z.number().nonnegative(),
  /** Total distributed across all LPs */
  totalAmount: z.number().nonnegative(),
  status: DistributionStatusSchema,
  notes: z.string().optional(),
});
export type Distribution = z.infer<typeof DistributionSchema>;

// ── Asset management block (aggregated for the deal) ─────────────────────────

export const AssetManagementDataSchema = z.object({
  /** 12-month NOI actuals vs. budget */
  noiRecords: z.array(NOIRecordSchema).default([]),
  /** Quarterly covenant reports */
  covenantReports: z.array(CovenantReportSchema).default([]),
  /** Exit strategy selection */
  exitStrategy: ExitStrategySchema,
  /** Past + projected distributions */
  distributions: z.array(DistributionSchema).default([]),
});
export type AssetManagementData = z.infer<typeof AssetManagementDataSchema>;
