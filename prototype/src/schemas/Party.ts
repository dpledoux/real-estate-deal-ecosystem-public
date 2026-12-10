import { z } from "zod";
import { RoleSchema } from "./Role";

export const PartySchema = z.object({
  id: z.string().uuid(),
  role: RoleSchema,
  personName: z.string(),
  firmName: z.string(),
  email: z.string().email(),
  phone: z.string().optional(),
  isCoSponsor: z.boolean().default(false),
  gpEquitySharePct: z.number().min(0).max(1).optional(),
});
export type Party = z.infer<typeof PartySchema>;
