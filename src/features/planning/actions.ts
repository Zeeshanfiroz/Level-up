"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser, workspaceSettings } from "@/server/session";
import { getDatabase } from "@/server/db";
import {
  saveGoal,
  addMilestone,
  checkMilestone,
  linkGoal,
  saveBlock,
  deleteBlock,
} from "@/server/planning";
import { goalInput, milestoneInput, blockInput } from "./model";
import { measureCommand, saveMeasure } from "@/server/goal-measures";
import { localDay } from "@/features/routines/schedule";
import { addPlanTask } from "@/server/plan-tasks";

export async function changePlan(form: FormData) {
  const user = await requireUser(),
    db = getDatabase();
  const value = (name: string) => form.get(name);
  const number = (name: string) => (value(name) ? Number(value(name)) : null);
  const id = z.uuid().safeParse(value("id"));
  if (!id.success) return { ok: false, message: "Invalid record." };
  const action = value("action");
  let ok = false,
    message = "Check the details and try again.";
  try {
    if (action === "goal") {
      const parsed = goalInput.safeParse({
        id: id.data,
        title: value("title"),
        start: value("start"),
        deadline: value("deadline") || null,
        description: value("description") ?? "",
        priority: value("priority") ?? "normal",
        state: value("state") ?? "active",
        ...(value("revision") && { revision: number("revision") }),
        dailyMinutes: number("dailyMinutes"),
        weeklyMinutes: number("weeklyMinutes"),
      });
      ok = parsed.success && (await saveGoal(db, user.id, parsed.data));
      message =
        "Keep milestones and dated plan tasks within the goal dates. If the goal changed, refresh and try again.";
    } else if (action === "measure" || action === "observe") {
      const parsed = measureCommand.safeParse({
        action,
        id: id.data,
        target: number("target"),
        ...(action === "measure"
          ? {
              goalId: value("goalId"),
              name: value("name"),
              unit: value("unit"),
            }
          : {
              measureId: value("measureId"),
              value: number("value"),
              day: value("day"),
            }),
      });
      ok =
        parsed.success &&
        (await saveMeasure(
          db,
          user.id,
          parsed.data,
          localDay(new Date(), (await workspaceSettings()).timeZone),
        ));
      message =
        "Check the metric, target and date. Each goal can have up to 20 metrics.";
    } else if (action === "milestone" || action === "planTask") {
      const parsed = milestoneInput.safeParse({
        id: id.data,
        goalId: value("goalId"),
        title: value("title"),
        due: value("due"),
      });
      const save = action === "planTask" ? addPlanTask : addMilestone;
      ok = parsed.success && (await save(db, user.id, parsed.data));
      message =
        action === "planTask"
          ? "Choose a task date within the goal."
          : "Choose a milestone date within the goal.";
    } else if (action === "check") {
      const completed = z.enum(["true", "false"]).safeParse(value("completed"));
      ok =
        completed.success &&
        (await checkMilestone(db, user.id, id.data, completed.data === "true"))
          .count === 1;
    } else if (action === "link" || action === "unlink") {
      const kind = z.enum(["task", "routine"]).safeParse(value("kind"));
      const goalId = z.uuid().safeParse(value("goalId"));
      ok =
        kind.success &&
        goalId.success &&
        (await linkGoal(
          db,
          user.id,
          goalId.data,
          kind.data,
          id.data,
          action === "link",
        ));
      message =
        "Check that the item is available and its due date fits the plan.";
    } else if (action === "block") {
      const parsed = blockInput.safeParse({
        id: id.data,
        title: value("title"),
        goalId: value("goalId") || null,
        start: value("start"),
        end: value("end"),
        revision: number("revision"),
        allowOverBudget: value("allowOverBudget") === "yes",
      });
      if (parsed.success) {
        const conflict = await saveBlock(
          db,
          user.id,
          (await workspaceSettings()).timeZone,
          parsed.data,
        );
        ok = conflict === null;
        if (conflict) message = conflict;
      } else message = "Enter a start and a later end on the same day.";
    } else if (action === "deleteBlock") {
      await deleteBlock(db, user.id, id.data);
      ok = true;
    }
  } catch {
    return {
      ok: false,
      message: "Could not save. Refresh to check the latest plan.",
    };
  }
  if (ok) {
    revalidatePath("/workspace/goals", "layout");
    revalidatePath("/workspace/calendar");
    if (action === "planTask") revalidatePath("/workspace/tasks");
  }
  return { ok, message: ok ? "Saved." : message };
}
