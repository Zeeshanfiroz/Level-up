"use server";
import { revalidatePath } from "next/cache";
import { getDatabase } from "@/server/db";
import { startFocus, updateFocus } from "@/server/focus";
import { requireUser, workspaceSettings } from "@/server/session";
import { focusChange, focusStart } from "./model";
import { z } from "zod";

const command = z.union([focusStart, focusChange]);

export async function saveFocus(input: unknown) {
  const user = await requireUser();
  const parsed = command.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      message: "Check the subject, timer settings and note.",
    };
  const db = getDatabase();
  const result =
    "mode" in parsed.data
      ? await startFocus(db, user.id, parsed.data)
      : await updateFocus(
          db,
          user.id,
          parsed.data,
          (await workspaceSettings()).timeZone,
        );
  revalidatePath("/workspace/focus");
  if (result === "completed") {
    revalidatePath("/workspace/rewards");
    revalidatePath("/workspace/goals", "layout");
    revalidatePath("/workspace");
  }
  switch (result) {
    case "busy":
      return {
        ok: false,
        message: "You already have a session. Continue it here.",
      };
    case "changed":
      return {
        ok: false,
        message:
          "Your timer changed in another tab. Review the latest session.",
      };
    case "unavailable":
      return {
        ok: false,
        message: "This goal, task or session is unavailable.",
      };
    case "goal-conflict":
      return {
        ok: false,
        message:
          "The task belongs to another goal. Select its goal or use automatic linking.",
      };
    case "early":
      return {
        ok: false,
        message:
          "The timer is still running. Wait for it to finish or cancel the session.",
      };
    case "already-saved":
      return { ok: true, message: "This session is already saved." };
    case "noted":
      return { ok: true, message: "Distraction note saved." };
    case "completed":
      return { ok: true, message: "Session completed." };
    case "cancelled":
      return { ok: true, message: "Session cancelled." };
    case "paused":
      return { ok: true, message: "Session paused." };
    default:
      return { ok: true, message: "Focus timer running." };
  }
}
