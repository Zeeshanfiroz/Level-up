"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/session";
import { getDatabase } from "@/server/db";
import { readSettings } from "@/server/account-settings";
import { createRoutine, recordRoutine, reviseRoutine } from "@/server/routines";
import { planFields, recordFields } from "./model";

const edit = z.strictObject({
  id: z.uuid(),
  revision: z.number().int().positive(),
});
export async function savePlan(form: FormData) {
  const user = await requireUser();
  const parsed = planFields.safeParse({
    title: form.get("title"),
    kind: form.get("kind"),
    unit: form.get("unit"),
    target: Number(form.get("target")),
    paused: form.has("paused"),
    anchor: form.get("anchor"),
    frequency: form.get("frequency"),
    interval: Number(form.get("interval")),
    weekdays: form.getAll("weekdays").map(Number),
  });
  if (!parsed.success)
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the schedule.",
    };
  const db = getDatabase();
  try {
    if (form.has("id")) {
      const version = edit.safeParse({
        id: form.get("id"),
        revision: Number(form.get("revision")),
      });
      if (
        !version.success ||
        !(await reviseRoutine(
          db,
          user.id,
          version.data.id,
          version.data.revision,
          parsed.data,
          new Date(),
        ))
      ) {
        return {
          ok: false,
          message: "This routine changed. Refresh before editing it again.",
        };
      }
    } else {
      const settings = await readSettings(db, user.id);
      await createRoutine(db, user.id, settings.timeZone, parsed.data);
    }
  } catch {
    return { ok: false, message: "Could not save the schedule. Try again." };
  }
  revalidatePath("/workspace/routines");
  return { ok: true, message: "Schedule saved." };
}

export async function saveRecord(form: FormData) {
  const user = await requireUser();
  const disposition = form.get("disposition");
  const parsed = recordFields.safeParse({
    id: form.get("id"),
    day: form.get("day"),
    disposition,
    amount: disposition === "recorded" ? Number(form.get("amount")) : 0,
  });
  if (!parsed.success)
    return { ok: false, message: "Enter a valid amount and date." };
  try {
    if (!(await recordRoutine(getDatabase(), user.id, parsed.data, new Date())))
      return {
        ok: false,
        message: "This date or amount is unavailable for the routine.",
      };
  } catch {
    return { ok: false, message: "Could not save the entry. Try again." };
  }
  revalidatePath("/workspace/routines");
  revalidatePath("/workspace/rewards");
  return { ok: true, message: "Entry saved." };
}
