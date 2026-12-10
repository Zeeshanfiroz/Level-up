import { z } from "zod";
import { scheduleFields, civilDate } from "./schedule";

export const planFields = scheduleFields
  .extend({
    title: z.string().trim().min(1).max(120),
    kind: z.enum(["task", "habit"]),
    unit: z.enum(["completion", "quantity", "minutes"]),
    target: z.number().int().min(1).max(100000),
    paused: z.boolean(),
  })
  .strict()
  .refine(
    (plan) => plan.kind === "habit" || plan.unit === "completion",
    "Recurring tasks use a completion target.",
  )
  .refine(
    (plan) => plan.unit !== "completion" || plan.target === 1,
    "Completion targets use one completion.",
  );
export type RoutinePlanFields = z.infer<typeof planFields>;

export const recordFields = z
  .strictObject({
    id: z.uuid(),
    day: civilDate,
    amount: z.number().int().min(0).max(100000),
    disposition: z.enum(["recorded", "skipped", "cancelled"]),
  })
  .refine((entry) => entry.disposition === "recorded" || entry.amount === 0);
export type RoutineRecord = z.infer<typeof recordFields>;

export function dayStatus(
  day: string,
  today: string,
  target: number,
  entry?: { amount: number; disposition: string },
) {
  if (entry?.disposition === "skipped" || entry?.disposition === "cancelled")
    return entry.disposition;
  if (entry && entry.amount >= target) return "completed";
  return day < today ? "missed" : "planned";
}
