import { z } from "zod";
import { StageSchema } from "./Document";

export const AgentNameSchema = z.enum([
  "underwriter-agent",
  "dd-agent",
  "capital-raise-agent",
  "lp-relations-agent",
  "closing-prep-agent",
]);
export type AgentName = z.infer<typeof AgentNameSchema>;

export const AgentActionStatusSchema = z.enum([
  "pending-approval", "approved", "rejected", "failed", "auto-applied",
]);
export type AgentActionStatus = z.infer<typeof AgentActionStatusSchema>;

export const AIAgentActionSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  agentName: AgentNameSchema,
  stage: StageSchema,
  invokedAt: z.string().datetime(),
  invokedByPartyId: z.string().uuid(),
  inputSummary: z.string(),
  inputDocumentIds: z.array(z.string().uuid()).default([]),
  outputSummary: z.string(),
  outputDocumentIds: z.array(z.string().uuid()).default([]),
  status: AgentActionStatusSchema,
  approvedByPartyId: z.string().uuid().optional(),
  approvedAt: z.string().datetime().optional(),
  errorLog: z.string().optional(),
});
export type AIAgentAction = z.infer<typeof AIAgentActionSchema>;
