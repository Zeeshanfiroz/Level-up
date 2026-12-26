import "server-only";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { civilDate } from "@/features/routines/schedule";
import { setTaskCompletion } from "./tasks";

const note = z.strictObject({
  action: z.literal("note"),
  day: civilDate,
  revision: z.number().int().nonnegative(),
  body: z.string().trim().max(2000),
});
const completion = z.strictObject({
  action: z.literal("complete"),
  id: z.uuid(),
  updatedAt: z.iso.datetime(),
});
export async function saveDaily(
  db: PrismaClient,
  userId: string,
  input: unknown,
  today: string,
) {
  const parsed = z
    .discriminatedUnion("action", [note, completion])
    .safeParse(input);
  if (!parsed.success) return false;
  const data = parsed.data;
  if (data.action === "complete") {
    const result = await setTaskCompletion(
      db,
      userId,
      data.id,
      true,
      new Date(data.updatedAt),
    );
    return result.count === 1;
  }
  if (data.day > today) return false;
  const day = new Date(data.day);
  if (data.revision === 0) {
    if (!data.body) return false;
    return (
      (
        await db.dailyNote.createMany({
          data: [{ userId, day, body: data.body }],
          skipDuplicates: true,
        })
      ).count === 1
    );
  }
  // Keep the revision even for a cleared note to detect older offline drafts.
  const result = await db.dailyNote.updateMany({
    where: { userId, day, revision: data.revision },
    data: { body: data.body, revision: { increment: 1 } },
  });
  return result.count === 1;
}
