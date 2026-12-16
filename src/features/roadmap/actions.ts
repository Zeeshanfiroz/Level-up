"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/session";
import { getDatabase } from "@/server/db";
import {
  changeDependency,
  reviseRoadmap,
  saveAvailability,
} from "@/server/roadmap";
import { dependencyInput, roadmapInput, windows } from "./model";

const preferences = z.strictObject({
  availability: windows,
  revision: z.number().int().nonnegative(),
});
export async function changeRoadmap(input: unknown) {
  const user = await requireUser();
  const parsed = z
    .union([preferences, dependencyInput, roadmapInput])
    .safeParse(input);
  if (!parsed.success)
    return "Check your entries. Use distinct tasks and non-overlapping time windows.";
  const data = parsed.data;
  const db = getDatabase();
  let error: string | null;
  if ("availability" in data)
    error = await saveAvailability(
      db,
      user.id,
      data.availability,
      data.revision,
    );
  else if ("prerequisiteId" in data)
    error = await changeDependency(
      db,
      user.id,
      data.taskId,
      data.prerequisiteId,
      data.remove,
    );
  else error = await reviseRoadmap(db, user.id, data);
  if (!error) {
    revalidatePath("/workspace/calendar");
    revalidatePath("/workspace/goals", "layout");
    revalidatePath("/workspace/tasks");
  }
  revalidatePath("/workspace/roadmap");
  return error;
}
