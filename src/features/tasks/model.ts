import { z } from "zod";
import { MAX_GUEST_TASKS, MAX_TASK_TITLE } from "@/features/guest/tasks";

const title = z
  .string()
  .trim()
  .min(1, "Enter a task title.")
  .max(MAX_TASK_TITLE);
export const taskId = z.uuid();
export const taskPriority = z.enum(["low", "normal", "high"]);
export const taskFields = z.strictObject({
  title,
  priority: taskPriority,
  category: z.string().trim().max(48).nullable(),
  tags: z.array(z.string().trim().min(1).max(32)).max(10),
  dueDate: z.iso.date().nullable(),
  estimateMinutes: z.number().int().min(1).max(1440).nullable(),
});

export const guestImport = z
  .array(
    z.strictObject({
      id: z.string().min(1).max(128),
      title,
      completed: z.boolean(),
    }),
  )
  .min(1)
  .max(MAX_GUEST_TASKS)
  .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length);

export const taskFilter = z.enum(["all", "open", "complete"]);
export const taskSearch = z
  .object({
    q: z.string().trim().max(120).default(""),
    status: taskFilter.default("all"),
    before: z.iso.datetime().optional(),
    cursor: taskId.optional(),
  })
  .refine((query) => Boolean(query.before) === Boolean(query.cursor));
export type TaskSearch = z.infer<typeof taskSearch>;
export type TaskFields = z.infer<typeof taskFields>;
export type TaskListRow = TaskFields & {
  subtasks: { id: string; title: string; completed: boolean }[];
  id: string;
  completedAt: string | null;
  createdAt: string;
};
