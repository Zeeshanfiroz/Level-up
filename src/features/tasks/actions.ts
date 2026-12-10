"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDatabase } from "@/server/db";
import { requireUser } from "@/server/session";
import {
  createTask,
  deleteTask,
  editTask,
  importGuestTasks,
  setTaskCompletion,
} from "@/server/tasks";
import { guestImport, taskFields, taskId } from "./model";

const mutation = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("create"), fields: taskFields }),
  z.strictObject({ action: z.literal("edit"), id: taskId, fields: taskFields }),
  z.strictObject({
    action: z.literal("complete"),
    id: taskId,
    complete: z.boolean(),
  }),
  z.strictObject({ action: z.literal("delete"), id: taskId }),
  z.strictObject({ action: z.literal("import"), tasks: guestImport }),
]);

export async function changeTasks(input: z.input<typeof mutation>) {
  const user = await requireUser();
  const parsed = mutation.safeParse(input);
  if (!parsed.success)
    return { ok: false, message: "Check the task details and try again." };
  const command = parsed.data;
  const db = getDatabase();
  let message = "Task saved.";
  try {
    switch (command.action) {
      case "create":
        await createTask(db, user.id, command.fields);
        break;
      case "edit":
        if (!(await editTask(db, user.id, command.id, command.fields)))
          return { ok: false, message: "This task is no longer available." };
        break;
      case "delete":
        await deleteTask(db, user.id, command.id);
        message = "Task deleted.";
        break;
      case "complete":
        await setTaskCompletion(db, user.id, command.id, command.complete);
        message = command.complete ? "Task completed." : "Task reopened.";
        break;
      case "import": {
        const count = await importGuestTasks(db, user.id, command.tasks);
        message = count === 1 ? "Imported 1 task." : `Imported ${count} tasks.`;
        break;
      }
    }
  } catch {
    return { ok: false, message: "Could not save this change. Try again." };
  }
  revalidatePath("/workspace/tasks");
  return { ok: true, message };
}
