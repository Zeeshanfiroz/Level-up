import "server-only";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";

export const personalRewardFields = z.strictObject({
  id: z.uuid(),
  title: z.string().trim().min(1).max(120),
  threshold: z.number().int().min(1).max(1_000_000),
});

export async function createPersonalReward(
  db: PrismaClient,
  userId: string,
  fields: z.infer<typeof personalRewardFields>,
) {
  const data = personalRewardFields.parse(fields);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    if (await tx.personalReward.findFirst({ where: { userId, id: data.id } }))
      return true;
    if ((await tx.personalReward.count({ where: { userId } })) >= 50)
      return false;
    await tx.personalReward.create({ data: { ...data, userId } });
    return true;
  });
}

export async function claimPersonalReward(
  db: PrismaClient,
  userId: string,
  id: string,
) {
  // Eligibility and the first claim are evaluated in the same database statement.
  const count = await db.$executeRaw`
    UPDATE personal_reward SET "claimedAt"=now()
    WHERE id=${id}::uuid AND "userId"=${userId} AND "claimedAt" IS NULL
      AND threshold <= (SELECT COALESCE(sum(points),0) FROM reward_entry WHERE "userId"=${userId})`;
  return (
    count > 0 ||
    Boolean(
      await db.personalReward.findFirst({
        where: { id, userId, claimedAt: { not: null } },
        select: { id: true },
      }),
    )
  );
}
