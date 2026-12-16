import { z } from "zod";

const base = {
  id: z.uuid(),
  subject: z.string().trim().min(1).max(80),
  taskId: z.uuid().nullable(),
  goalId: z.uuid().nullable().optional(),
  breakMinutes: z.number().int().min(0).max(60),
};
export const focusStart = z.discriminatedUnion("mode", [
  z.strictObject({ ...base, mode: z.literal("stopwatch") }),
  z.strictObject({ ...base, mode: z.literal("pomodoro") }),
  z.strictObject({
    ...base,
    mode: z.literal("custom"),
    minutes: z.number().int().min(1).max(240),
  }),
]);
export const focusChange = z
  .strictObject({
    id: z.uuid(),
    revision: z.number().int().positive(),
    action: z.enum(["pause", "resume", "finish", "cancel", "note"]),
    note: z.string().trim().max(500).optional(),
  })
  .refine((value) => value.action !== "note" || value.note !== undefined);
export type FocusStart = z.infer<typeof focusStart>;
export type FocusChange = z.infer<typeof focusChange>;

export type ActiveTimer = {
  id: string;
  subject: string;
  mode: string;
  revision: number;
  elapsedMs: number;
  runningSince: Date | null;
  targetMs: number | null;
  note: string;
  breakMinutes: number;
  task: { title: string } | null;
  goal: { title: string } | null;
};

export function elapsedAt(
  timer: Pick<ActiveTimer, "elapsedMs" | "runningSince" | "targetMs">,
  at: number,
) {
  const delta = timer.runningSince
    ? Math.max(0, at - timer.runningSince.getTime())
    : 0;
  return Math.min(timer.targetMs ?? 86_400_000, timer.elapsedMs + delta);
}

export function clockText(milliseconds: number) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}
