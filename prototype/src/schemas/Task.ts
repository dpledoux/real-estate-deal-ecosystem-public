import { z } from "zod";
import { StageSchema } from "./Document";
import { RoleSchema } from "./Role";

export const TaskStatusSchema = z.enum([
  "todo", "in-progress", "blocked", "done", "skipped",
]);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const TaskSchema = z.object({
  id: z.string().uuid(),
  dealId: z.string().uuid(),
  stage: StageSchema,
  title: z.string(),
  description: z.string().optional(),
  assigneeRole: RoleSchema,
  assigneePartyId: z.string().uuid().optional(),
  status: TaskStatusSchema,
  dueDate: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  visibility: z.array(RoleSchema).min(1),
  outputDocumentIds: z.array(z.string().uuid()).default([]),
});
export type Task = z.infer<typeof TaskSchema>;
