"use server";
import { revalidatePath } from "next/cache";
import { getDatabase } from "@/server/db";
import { requireUser, workspaceSettings } from "@/server/session";
import {
  createChallenge,
  reviseSchedule,
  recordPractice,
} from "@/server/challenges";
import { localDay } from "@/features/routines/schedule";

export async function startChallenge(input: unknown) {
  const user = await requireUser();
  const ok = await createChallenge(getDatabase(), user.id, input);
  if (ok) revalidatePath("/workspace/goals", "layout");
  return ok;
}
export async function changeSchedule(input: unknown) {
  const user = await requireUser();
  const ok = await reviseSchedule(getDatabase(), user.id, input);
  if (ok) revalidatePath("/workspace/goals", "layout");
  return ok;
}
export async function addPractice(input: unknown) {
  const user = await requireUser();
  const ok = await recordPractice(
    getDatabase(),
    user.id,
    input,
    localDay(new Date(), (await workspaceSettings()).timeZone),
  );
  if (ok) {
    revalidatePath("/workspace/goals", "layout");
    revalidatePath("/workspace/analytics");
  }
  return ok;
}
