import { z } from "zod";

export const RoleSchema = z.enum([
  "sponsor",
  "lp",
  "broker",
  "lender",
  "attorney",
  "title",
]);
export type Role = z.infer<typeof RoleSchema>;

// A Viewer is the identity that the projection runs against.
// In the prototype, this comes from a "view as" role-switcher;
// in production it would be the session.
export const ViewerSchema = z.object({
  role: RoleSchema,
  partyId: z.string().uuid(),
});
export type Viewer = z.infer<typeof ViewerSchema>;
