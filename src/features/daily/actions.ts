"use server";
import { revalidatePath } from "next/cache";
import { currentSession, workspaceSettings } from "@/server/session";
import { sessionMarker } from "@/server/account-privacy";
import { saveDaily } from "@/server/daily";
import { getDatabase } from "@/server/db";
import { localDay } from "@/features/routines/schedule";

export async function syncDaily(marker: string, data: unknown) {
  const session = await currentSession();
  if (!session || marker !== sessionMarker(session.session.id))
    return "Session changed. Reload and sign in again.";
  const { timeZone } = await workspaceSettings();
  const saved = await saveDaily(
    getDatabase(),
    session.user.id,
    data,
    localDay(new Date(), timeZone),
  );
  if (!saved)
    return "This item changed or is unavailable. Check the latest version before trying again.";
  revalidatePath("/workspace", "layout");
  return null;
}
