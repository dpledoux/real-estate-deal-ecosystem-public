import { z } from "zod";

export const OfferingDocumentTypeSchema = z.enum([
  "ppm",
  "subscription-agreement",
  "capital-call-instructions",
  "investor-accreditation",
  "k1",
  "other",
]);
export type OfferingDocumentType = z.infer<typeof OfferingDocumentTypeSchema>;

export const OfferingDocumentSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  name: z.string(),
  type: OfferingDocumentTypeSchema,
  uploadedAt: z.string().datetime(),
  uploadedByPartyId: z.string().uuid(),
  sizeKb: z.number().positive(),
  /** True means this is the current/active version shown to LPs */
  isCurrentVersion: z.boolean().default(true),
  /** Version label e.g. "v2" */
  version: z.string().optional(),
  /** Whether LPs can e-sign this document */
  requiresESign: z.boolean().default(false),
});
export type OfferingDocument = z.infer<typeof OfferingDocumentSchema>;
