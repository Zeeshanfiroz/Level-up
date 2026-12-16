import "server-only";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { civilDate, shiftDate } from "@/features/routines/schedule";

const target = z.number().positive().max(1_000_000_000);
export const measureCommand = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("measure"),
    id: z.uuid(),
    goalId: z.uuid(),
    name: z.string().trim().min(1).max(80),
    unit: z.string().trim().min(1).max(32),
    target,
  }),
  z.strictObject({
    action: z.literal("observe"),
    id: z.uuid(),
    measureId: z.uuid(),
    day: civilDate,
    value: z.number().min(-1_000_000_000).max(1_000_000_000),
    target,
  }),
]);

export function saveMeasure(
  db: PrismaClient,
  userId: string,
  command: z.infer<typeof measureCommand>,
  today: string,
) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    if (command.action === "measure") {
      const { goalId, id, name, unit, target } = command;
      const goal = await tx.goal.findUnique({
        where: { id: goalId, userId },
        select: { _count: { select: { measures: true } } },
      });
      if (!goal) return false;
      if (await tx.goalMeasure.findUnique({ where: { id, goalId } }))
        return true;
      if (goal._count.measures >= 20) return false;
      await tx.goalMeasure.create({ data: { id, goalId, name, unit, target } });
      return true;
    }
    const { id, measureId, day, value, target } = command;
    if (day > today) return false;
    const measure = await tx.goalMeasure.findFirst({
      where: { id: measureId, goal: { userId } },
      select: { goal: { select: { start: true } } },
    });
    if (!measure || day < measure.goal.start.toISOString().slice(0, 10))
      return false;
    if (await tx.measureEntry.findUnique({ where: { id, measureId } }))
      return true;
    const date = new Date(day + "T00:00:00Z");
    const newer = await tx.measureEntry.findFirst({
      where: { measureId, day: { gt: date } },
      select: { id: true },
    });
    if (!newer)
      await tx.goalMeasure.update({
        where: { id: measureId },
        data: { target },
      });
    await tx.measureEntry.create({
      data: { id, measureId, day: date, value, target },
    });
    return true;
  });
}

export async function goalTime(
  db: PrismaClient,
  userId: string,
  goalId: string,
  today: string,
  timeZone: string,
) {
  const first = shiftDate(today, -6);
  const rows = await db.$queryRaw<
    { day: string; planned: number; actual: number }[]
  >`
    WITH dates AS (
      SELECT ${first}::date+n AS day FROM generate_series(0,6) n
    ), bounds AS (
      SELECT day,day::timestamp AT TIME ZONE ${timeZone} AS lo,(day+1)::timestamp AT TIME ZONE ${timeZone} AS hi FROM dates
    )
    SELECT day::text AS day,
      COALESCE((SELECT sum(extract(epoch FROM least("end",hi)-greatest(start,lo))*1000)
        FROM time_block WHERE "userId"=${userId} AND "goalId"=${goalId}::uuid AND start<hi AND "end">lo),0)::float8 AS planned,
      COALESCE((SELECT sum("elapsedMs") FROM focus_session WHERE "userId"=${userId} AND "goalId"=${goalId}::uuid
        AND status='completed' AND "endedAt">=lo AND "endedAt"<hi),0)::float8 AS actual
    FROM bounds ORDER BY day`;
  return {
    rows,
    planned: rows.reduce((total, row) => total + row.planned, 0),
    actual: rows.reduce((total, row) => total + row.actual, 0),
  };
}
