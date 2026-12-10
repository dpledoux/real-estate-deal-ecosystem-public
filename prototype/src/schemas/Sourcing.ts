/**
 * Sourcing stage schemas — IOI and LOI
 *
 * IOI (Indication of Interest): informal expression before LOI.
 * LOI (Letter of Intent): formal negotiated offer before PSA.
 */
import { z } from "zod";

// ── IOI status ────────────────────────────────────────────────────────────────
export const IoiStatusSchema = z.enum([
  "pending-response",
  "accepted",
  "rejected",
  "replaced-by-loi",
]);
export type IoiStatus = z.infer<typeof IoiStatusSchema>;

// ── IOI contingency ───────────────────────────────────────────────────────────
export const IoiContingencySchema = z.object({
  type: z.string(),
  description: z.string(),
});
export type IoiContingency = z.infer<typeof IoiContingencySchema>;

// ── Indication of Interest ────────────────────────────────────────────────────
export const IoiSchema = z.object({
  id: z.string().uuid(),
  submittedDate: z.string().datetime(),
  submittedBy: z.string(),
  submittedByPartyId: z.string().uuid(),
  priceIndicated: z.number().positive(),
  status: IoiStatusSchema,
  /** Seller's response text, if any */
  sellerResponse: z.string().optional(),
  responseDate: z.string().datetime().optional(),
  notes: z.string().optional(),
  contingencies: z.array(IoiContingencySchema).default([]),
});
export type Ioi = z.infer<typeof IoiSchema>;

// ── LOI status ────────────────────────────────────────────────────────────────
export const LoiStatusSchema = z.enum([
  "draft",
  "negotiating",
  "signed",
  "expired",
  "voided",
]);
export type LoiStatus = z.infer<typeof LoiStatusSchema>;

// ── LOI contingency ───────────────────────────────────────────────────────────
export const LoiContingencyStatusSchema = z.enum([
  "pending",
  "satisfied",
  "removed",
]);
export type LoiContingencyStatus = z.infer<typeof LoiContingencyStatusSchema>;

export const LoiContingencySchema = z.object({
  type: z.string(),
  description: z.string(),
  daysToRemove: z.number().int().nonnegative(),
  status: LoiContingencyStatusSchema,
  /** Whether this contingency is primarily a legal term (for attorney view filtering) */
  isLegalTerm: z.boolean().default(false),
  /** Whether this contingency is financing-related (for lender view filtering) */
  isFinancingTerm: z.boolean().default(false),
});
export type LoiContingency = z.infer<typeof LoiContingencySchema>;

// ── EMD status ────────────────────────────────────────────────────────────────
export const EmdStatusSchema = z.enum([
  "pending",
  "deposited",
  "applied-to-purchase",
  "refunded",
]);
export type EmdStatus = z.infer<typeof EmdStatusSchema>;

// ── LOI version (amendment history) ──────────────────────────────────────────
export const LoiVersionSchema = z.object({
  versionNumber: z.number().int().positive(),
  date: z.string().datetime(),
  fromParty: z.string(),
  summary: z.string(),
  purchasePrice: z.number().positive(),
});
export type LoiVersion = z.infer<typeof LoiVersionSchema>;

// ── LOI negotiation track (party-level) ──────────────────────────────────────
export const LoiNegotiationTrackItemSchema = z.object({
  party: z.string(),
  date: z.string().datetime(),
  action: z.enum(["submitted", "accepted", "countered", "rejected"]),
  note: z.string().optional(),
});
export type LoiNegotiationTrackItem = z.infer<typeof LoiNegotiationTrackItemSchema>;

// ── Letter of Intent ──────────────────────────────────────────────────────────
export const LoiSchema = z.object({
  status: LoiStatusSchema,
  signedDate: z.string().datetime().optional(),
  expirationDate: z.string().datetime().optional(),
  purchasePrice: z.number().positive(),
  contingencies: z.array(LoiContingencySchema).default([]),
  /** Earnest money deposit amount */
  emd: z.number().nonnegative(),
  emdStatus: EmdStatusSchema,
  /** Target closing date ISO string */
  closingDateTarget: z.string().datetime().optional(),
  /** Seller carryback amount, if any */
  sellerCarryback: z.number().nonnegative().optional(),
  /** Free-text assumptions */
  assumptions: z.string().optional(),
  /** Amendment/version history */
  versions: z.array(LoiVersionSchema).default([]),
  /** Per-party negotiation log */
  negotiationTrack: z.array(LoiNegotiationTrackItemSchema).default([]),
});
export type Loi = z.infer<typeof LoiSchema>;

// ── Sourcing offering memorandum reference ────────────────────────────────────
export const OfferingMemorandumRefSchema = z.object({
  /** Document ID in deal.documents */
  documentId: z.string().uuid().optional(),
  /** If no document uploaded, a placeholder label */
  label: z.string(),
  /** Direct download URL (mocked) */
  downloadUrl: z.string().optional(),
});
export type OfferingMemorandumRef = z.infer<typeof OfferingMemorandumRefSchema>;
