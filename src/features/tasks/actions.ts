"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDatabase } from "@/server/db";
import { requireUser, workspaceSettings } from "@/server/session";
import {
  addSubtask,
  carryTaskToToday,
  updateSubtask,
  removeSubtask,
} from "@/server/subtasks";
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
  z.strictObject({
    action: z.literal("addSubtask"),
    id: taskId,
    subtaskId: taskId,
    title: z.string().trim().min(1).max(120),
  }),
  z.strictObject({
    action: z.literal("updateSubtask"),
    id: taskId,
    subtaskId: taskId,
    completed: z.boolean(),
  }),
  z.strictObject({
    action: z.literal("removeSubtask"),
    id: taskId,
    subtaskId: taskId,
  }),
  z.strictObject({
    action: z.literal("carry"),
    id: taskId,
    previous: z.iso.date(),
  }),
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
      case "addSubtask":
        if (
          !(await addSubtask(
            db,
            user.id,
            command.id,
            command.subtaskId,
            command.title,
          ))
        )
          return {
            ok: false,
            message: "Task unavailable or checklist limit of 50 reached.",
          };
        message = "Subtask added.";
        break;
      case "updateSubtask": {
        const changed = await updateSubtask(
          db,
          user.id,
          command.id,
          command.subtaskId,
          command.completed,
        );
        if (!changed.count)
          return { ok: false, message: "Subtask unavailable." };
        message = "Checklist updated.";
        break;
      }
      case "removeSubtask":
        await removeSubtask(db, user.id, command.id, command.subtaskId);
        message = "Subtask removed.";
        break;
      case "carry":
        if (
          !(await carryTaskToToday(
            db,
            user.id,
            command.id,
            command.previous,
            (await workspaceSettings()).timeZone,
            new Date(),
          ))
        )
          return {
            ok: false,
            message:
              "Check the latest task and make sure today is within its plan dates.",
          };
        message = "Task moved to today.";
        break;
      case "create":
        await createTask(db, user.id, command.fields);
        break;
      case "edit":
        if (!(await editTask(db, user.id, command.id, command.fields)))
          return {
            ok: false,
            message:
              "Check that the task is available and its due date fits the linked plan.",
          };
        break;
      case "delete":
        await deleteTask(db, user.id, command.id);
        message = "Task deleted.";
        break;
      case "complete": {
        const changed = await setTaskCompletion(
          db,
          user.id,
          command.id,
          command.complete,
        );
        if (
          command.complete &&
          !changed.count &&
          (await db.task.findFirst({
            where: { id: command.id, userId: user.id, completedAt: null },
            select: { id: true },
          }))
        ) {
          return {
            ok: false,
            message: "Complete the prerequisite tasks first.",
          };
        }
        message = command.complete ? "Task completed." : "Task reopened.";
        break;
      }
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
  revalidatePath("/workspace");
  if (command.action === "complete" || command.action === "delete")
    revalidatePath("/workspace/rewards");
  return { ok: true, message };
}
