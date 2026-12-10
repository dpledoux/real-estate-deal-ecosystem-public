import { z } from "zod";

export const PropertyConditionSchema = z.enum([
  "excellent", "good", "fair", "poor",
]);

// ── Rent roll entry (unit-mix breakdown) ──────────────────────────────────────
export const RentRollEntrySchema = z.object({
  unitType: z.string(),       // e.g. "1BR/1BA"
  count: z.number().int().positive(),
  occupiedCount: z.number().int().nonnegative(),
  avgRent: z.number().nonnegative(),
  marketRent: z.number().nonnegative(),
  leaseExpiryNote: z.string().optional(),
});
export type RentRollEntry = z.infer<typeof RentRollEntrySchema>;

// ── Market context ────────────────────────────────────────────────────────────
export const MarketContextSchema = z.object({
  submarket: z.string(),
  recentComps: z.array(z.object({
    name: z.string(),
    salePrice: z.number().nonnegative(),
    capRate: z.number().nonnegative(),
    saleDate: z.string(),
  })).default([]),
  demographicNotes: z.string().optional(),
  employmentNote: z.string().optional(),
});
export type MarketContext = z.infer<typeof MarketContextSchema>;

export const PropertySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  addressLine1: z.string(),
  addressLine2: z.string().optional(),
  city: z.string(),
  state: z.string().length(2),
  postalCode: z.string(),
  market: z.string(),
  submarket: z.string().optional(),
  propertyType: z.enum(["multifamily", "office", "retail", "industrial", "mixed-use"]),
  units: z.number().int().positive(),
  yearBuilt: z.number().int().min(1800).max(2100),
  condition: PropertyConditionSchema,
  currentAvgRent: z.number().nonnegative(),
  marketAvgRent: z.number().nonnegative(),
  occupancyPct: z.number().min(0).max(1),
  // ── Sourcing-stage enrichments ──
  /** Trailing-12-month net operating income */
  currentNoi: z.number().nonnegative().optional(),
  /** Asking price from broker listing (may differ from acquisitionPrice) */
  askingPrice: z.number().positive().optional(),
  /** Unit-mix rent roll breakdown for sourcing overview */
  rentRoll: z.array(RentRollEntrySchema).default([]),
  /** Property photo URLs (mocked) */
  photos: z.array(z.string()).default([]),
  /** Market context for sourcing analysis */
  marketContext: MarketContextSchema.optional(),
  /** Narrative description of value-add opportunity */
  valueAddDescription: z.string().optional(),
});
export type Property = z.infer<typeof PropertySchema>;
