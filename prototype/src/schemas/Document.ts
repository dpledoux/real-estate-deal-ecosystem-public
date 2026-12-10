import { z } from "zod";
import { RoleSchema } from "./Role";

export const StageSchema = z.enum([
  "sourcing", "loi", "dd", "closing", "asset-mgmt", "exit",
]);
export type Stage = z.infer<typeof StageSchema>;

export const DocumentCategorySchema = z.enum([
  // Sourcing / Underwriting
  "offering-memorandum", "rent-roll", "t12", "sda-model", "comp-set",
  // LOI / Closing legal
  "loi", "psa", "psa-redline", "amendment", "deed",
  // DD
  "inspection", "phase-i-environmental", "phase-ii-environmental",
  "survey", "appraisal",
  // Lender
  "lender-term-sheet", "loan-commitment", "loan-docs", "guarantor-package",
  // Title
  "title-commitment", "title-policy", "tax-cert", "wire-instructions",
  // Capital raise
  "ppm", "subscription-agreement", "capital-call-notice", "k1",
  // Asset mgmt
  "settlement-statement", "coi", "operating-report", "covenant-cert",
  // Catch-all
  "other",
]);
export type DocumentCategory = z.infer<typeof DocumentCategorySchema>;

export const DocumentVersionSchema = z.object({
  versionNumber: z.number().int().positive(),
  uploadedAt: z.string().datetime(),
  uploadedByPartyId: z.string().uuid(),
  filename: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  isSigned: z.boolean().default(false),
  signedAt: z.string().datetime().optional(),
  signatureProvider: z.literal("docusign").optional(),
});
export type DocumentVersion = z.infer<typeof DocumentVersionSchema>;

export const DocumentSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  category: DocumentCategorySchema,
  stage: StageSchema,
  title: z.string(),
  visibility: z.array(RoleSchema).min(1),
  visibleToPartyIds: z.array(z.string().uuid()).optional(),
  versions: z.array(DocumentVersionSchema).min(1),
  /** AI-generated summary shown in DocumentPreview center pane */
  aiSummary: z.string().optional(),
  /** True if AI or human has flagged a risk in this document */
  hasRisk: z.boolean().optional(),
});
export type Document = z.infer<typeof DocumentSchema>;
