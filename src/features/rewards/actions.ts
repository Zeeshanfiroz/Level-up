"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser, workspaceSettings } from "@/server/session";
import { getDatabase } from "@/server/db";
import { setRecoveryDay } from "@/server/rewards";
import {
  claimPersonalReward,
  createPersonalReward,
  personalRewardFields,
} from "@/server/personal-rewards";
import { civilDate, localDay } from "@/features/routines/schedule";
export async function changeRecovery(data: FormData) {
  const user = await requireUser();
  const parsed = z
    .object({ day: civilDate, operation: z.enum(["add", "remove"]) })
    .safeParse({ day: data.get("day"), operation: data.get("operation") });
  if (!parsed.success) return "Choose a valid recovery date.";
  const today = localDay(new Date(), (await workspaceSettings()).timeZone);
  if (
    !(await setRecoveryDay(
      getDatabase(),
      user.id,
      parsed.data.day,
      today,
      parsed.data.operation === "add",
    ))
  )
    return "Choose today or an earlier day.";
  revalidatePath("/workspace/rewards");
  return "Recovery days updated.";
}

export async function changePersonalReward(data: FormData) {
  const user = await requireUser();
  const db = getDatabase();
  const operation = z
    .enum(["create", "claim", "remove"])
    .safeParse(data.get("operation"));
  const id = z.uuid().safeParse(data.get("id"));
  if (!operation.success || !id.success)
    return { ok: false, message: "Check the reward details." };
  let message: string;
  if (operation.data === "create") {
    const fields = personalRewardFields.safeParse({
      id: id.data,
      title: data.get("title"),
      threshold: Number(data.get("threshold")),
    });
    if (!fields.success)
      return {
        ok: false,
        message: "Enter a name and an XP target between 1 and 1,000,000.",
      };
    if (!(await createPersonalReward(db, user.id, fields.data)))
      return { ok: false, message: "You can keep up to 50 personal rewards." };
    message = "Personal reward saved.";
  } else if (operation.data === "claim") {
    if (!(await claimPersonalReward(db, user.id, id.data)))
      return {
        ok: false,
        message: "This reward is unavailable or needs more XP.",
      };
    message = "Reward claimed.";
  } else {
    await db.personalReward.deleteMany({
      where: { userId: user.id, id: id.data },
    });
    message = "Personal reward removed.";
  }
  revalidatePath("/workspace/rewards");
  return { ok: true, message };
}
