import { z } from "zod";

export const IntegrationSyncSchema = z.object({
  lastSyncedAt: z.string().datetime().optional(),
  status: z.enum(["ok", "stale", "error", "not-configured"]),
  errorMessage: z.string().optional(),
});
export type IntegrationSync = z.infer<typeof IntegrationSyncSchema>;

export const IntegrationStateSchema = z.object({
  yardi: IntegrationSyncSchema,
  appfolio: IntegrationSyncSchema,
  docusign: IntegrationSyncSchema,
  calendarFeed: IntegrationSyncSchema,
  kyc: IntegrationSyncSchema,
});
export type IntegrationState = z.infer<typeof IntegrationStateSchema>;
