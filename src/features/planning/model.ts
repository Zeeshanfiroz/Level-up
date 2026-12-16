import { z } from "zod";
import { civilDate } from "@/features/routines/schedule";
const name = z.string().trim().min(1).max(120);
export const goalStates = [
  "draft",
  "active",
  "paused",
  "completed",
  "cancelled",
  "archived",
] as const;
export const goalInput = z
  .strictObject({
    id: z.uuid(),
    title: name,
    start: civilDate,
    deadline: civilDate.nullable().optional(),
    description: z.string().trim().max(2000).optional(),
    priority: z.enum(["low", "normal", "high"]).optional(),
    state: z.enum(goalStates).optional(),
    revision: z.number().int().positive().optional(),
    dailyMinutes: z.number().int().min(1).max(1440).nullable(),
    weeklyMinutes: z.number().int().min(1).max(10080).nullable(),
  })
  .refine(
    (value) => !value.deadline || value.start <= value.deadline,
    "The deadline must be on or after the start.",
  );
export const milestoneInput = z.strictObject({
  id: z.uuid(),
  goalId: z.uuid(),
  title: name,
  due: civilDate,
});
const wallTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/)
  .refine((value) => civilDate.safeParse(value.slice(0, 10)).success);
export const blockInput = z
  .strictObject({
    id: z.uuid(),
    title: name,
    start: wallTime,
    end: wallTime,
    goalId: z.uuid().nullable(),
    revision: z.number().int().positive().nullable(),
    allowOverBudget: z.boolean().optional(),
  })
  .refine(
    (input) =>
      input.end > input.start &&
      input.start.slice(0, 10) === input.end.slice(0, 10),
    "The block must finish later on the same planner day.",
  );
export type BlockInput = z.infer<typeof blockInput>;
export type GoalInput = z.infer<typeof goalInput>;

export function milestoneProgress(done: number, total: number) {
  return total ? Math.round((done * 100) / total) : null;
}
