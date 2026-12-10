/**
 * Closing-stage schemas.
 *
 * Covers:
 *   - ClosingChecklistItem — the 12-item pre-closing checklist
 *   - LenderCondition      — conditions the lender requires before funding
 *   - TitleException       — Schedule B exceptions on the title commitment
 *   - TitleCommitment      — wrapper for the title commitment + exceptions
 *   - RecordingMilestone   — individual milestone in the deed recording timeline
 *   - RecordingStatus      — aggregated recording timeline object
 *
 * Source of truth: P10.4 engineering plan (closing stage)
 */
import { z } from "zod";
import { RoleSchema } from "./Role";

// ── Shared status enum (reused across checklist + lender conditions) ──────────

export const ClosingItemStatusSchema = z.enum([
  "not-started",
  "in-progress",
  "blocked",
  "done",
  "waived",
]);
export type ClosingItemStatus = z.infer<typeof ClosingItemStatusSchema>;

// ── Closing checklist category ────────────────────────────────────────────────

export const ClosingChecklistCategorySchema = z.enum([
  "legal",
  "title",
  "lender",
  "broker",
  "sponsor",
]);
export type ClosingChecklistCategory = z.infer<
  typeof ClosingChecklistCategorySchema
>;

// ── ClosingChecklistItem ──────────────────────────────────────────────────────

export const ClosingChecklistItemSchema = z.object({
  id: z.string().uuid(),
  /** Display order */
  itemNumber: z.number().int().positive(),
  name: z.string(),
  /** Which persona "owns" this item (primary responsible party) */
  ownerRole: RoleSchema,
  category: ClosingChecklistCategorySchema,
  status: ClosingItemStatusSchema,
  dueDate: z.string().datetime().optional(),
  notes: z.string().optional(),
});
export type ClosingChecklistItem = z.infer<typeof ClosingChecklistItemSchema>;

// ── LenderCondition ───────────────────────────────────────────────────────────

export const LenderConditionStatusSchema = z.enum([
  "outstanding",
  "satisfied",
  "waived",
]);
export type LenderConditionStatus = z.infer<typeof LenderConditionStatusSchema>;

export const LenderConditionSchema = z.object({
  id: z.string().uuid(),
  conditionNumber: z.number().int().positive(),
  description: z.string(),
  status: LenderConditionStatusSchema,
  /** Supporting evidence or notes attached when satisfying this condition */
  evidence: z.string().optional(),
  waived: z.boolean().default(false),
});
export type LenderCondition = z.infer<typeof LenderConditionSchema>;

// ── TitleException ────────────────────────────────────────────────────────────

export const TitleExceptionResolvedStatusSchema = z.enum([
  "unresolved",
  "approved-attorney",
  "approved-lender",
  "waived",
]);
export type TitleExceptionResolvedStatus = z.infer<
  typeof TitleExceptionResolvedStatusSchema
>;

export const TitleExceptionSchema = z.object({
  id: z.string().uuid(),
  description: z.string(),
  resolvedStatus: TitleExceptionResolvedStatusSchema,
});
export type TitleException = z.infer<typeof TitleExceptionSchema>;

// ── TitleCommitment ───────────────────────────────────────────────────────────

export const TitleCommitmentStatusSchema = z.enum([
  "issued",
  "exceptions-pending",
  "clear",
]);
export type TitleCommitmentStatus = z.infer<typeof TitleCommitmentStatusSchema>;

export const TitleCommitmentSchema = z.object({
  issuedDate: z.string().datetime(),
  status: TitleCommitmentStatusSchema,
  exceptions: z.array(TitleExceptionSchema).default([]),
});
export type TitleCommitment = z.infer<typeof TitleCommitmentSchema>;

// ── RecordingMilestone ────────────────────────────────────────────────────────

export const RecordingMilestoneStatusSchema = z.enum([
  "pending",
  "completed",
]);
export type RecordingMilestoneStatus = z.infer<
  typeof RecordingMilestoneStatusSchema
>;

export const RecordingMilestoneSchema = z.object({
  id: z.string().uuid(),
  /** e.g. "deed-prepared", "deed-signed", "submitted", "recorded" */
  key: z.string(),
  label: z.string(),
  ownerRole: RoleSchema,
  status: RecordingMilestoneStatusSchema,
  completedAt: z.string().datetime().optional(),
});
export type RecordingMilestone = z.infer<typeof RecordingMilestoneSchema>;

// ── RecordingStatus ───────────────────────────────────────────────────────────

export const RecordingStatusSchema = z.object({
  targetRecordingDate: z.string().datetime().optional(),
  actualRecordingDate: z.string().datetime().optional(),
  countyRecordingNumber: z.string().optional(),
  milestones: z.array(RecordingMilestoneSchema),
});
export type RecordingStatus = z.infer<typeof RecordingStatusSchema>;
