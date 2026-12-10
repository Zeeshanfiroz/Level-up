import "server-only";
import type { PrismaClient, RoutinePlan } from "@/generated/prisma/client";
import {
  planFields,
  dayStatus,
  recordFields,
  type RoutinePlanFields,
  type RoutineRecord,
} from "@/features/routines/model";
import { isScheduled, localDay, shiftDate } from "@/features/routines/schedule";

const dateValue = (day: string) => new Date(day + "T00:00:00Z");
const dateText = (day: Date) => day.toISOString().slice(0, 10);
const pageSize = 20;

function fields(plan: RoutinePlan) {
  return planFields.parse({
    title: plan.title,
    kind: plan.kind,
    unit: plan.unit,
    target: plan.target,
    paused: plan.paused,
    anchor: dateText(plan.anchor),
    frequency: plan.frequency,
    interval: plan.interval,
    weekdays: plan.weekdays,
  });
}

export function createRoutine(
  db: PrismaClient,
  userId: string,
  timeZone: string,
  input: RoutinePlanFields,
) {
  const data = planFields.parse(input),
    anchor = dateValue(data.anchor);
  return db.routine.create({
    data: {
      userId,
      timeZone,
      plans: { create: { ...data, anchor, effectiveFrom: anchor } },
    },
    select: { id: true },
  });
}

export async function reviseRoutine(
  db: PrismaClient,
  userId: string,
  id: string,
  revision: number,
  input: RoutinePlanFields,
  now: Date,
) {
  const data = planFields.parse(input);
  return db.$transaction(async (tx) => {
    const changed = await tx.routine.updateMany({
      where: { id, userId, revision },
      data: { revision: { increment: 1 } },
    });
    if (!changed.count) return false;
    const current = await tx.routinePlan.findFirstOrThrow({
      where: { routineId: id, until: null },
      include: { routine: { select: { timeZone: true } } },
    });
    const tomorrow = shiftDate(localDay(now, current.routine.timeZone), 1);
    const plan = { ...data, anchor: dateValue(data.anchor) };
    if (dateText(current.effectiveFrom) >= tomorrow) {
      await tx.routinePlan.update({
        where: {
          routineId_effectiveFrom: {
            routineId: id,
            effectiveFrom: current.effectiveFrom,
          },
        },
        data: plan,
      });
    } else {
      const effectiveFrom = dateValue(tomorrow);
      await tx.routinePlan.update({
        where: {
          routineId_effectiveFrom: {
            routineId: id,
            effectiveFrom: current.effectiveFrom,
          },
        },
        data: { until: effectiveFrom },
      });
      await tx.routinePlan.create({
        data: { ...plan, routineId: id, effectiveFrom },
      });
    }
    return true;
  });
}

export async function recordRoutine(
  db: PrismaClient,
  userId: string,
  input: RoutineRecord,
  now: Date,
) {
  const data = recordFields.parse(input),
    day = dateValue(data.day);
  return db.$transaction(async (tx) => {
    const plan = await tx.routinePlan.findFirst({
      where: {
        routineId: data.id,
        routine: { userId },
        effectiveFrom: { lte: day },
        OR: [{ until: null }, { until: { gt: day } }],
      },
      include: { routine: { select: { timeZone: true } } },
    });
    if (
      !plan ||
      plan.paused ||
      data.day > localDay(now, plan.routine.timeZone) ||
      !isScheduled(fields(plan), data.day)
    )
      return false;
    if (plan.unit === "completion" && data.amount > 1) return false;
    const values = { amount: data.amount, disposition: data.disposition };
    await tx.routineEntry.upsert({
      where: { routineId_day: { routineId: data.id, day } },
      create: {
        routineId: data.id,
        day,
        planFrom: plan.effectiveFrom,
        ...values,
      },
      update: values,
    });
    return true;
  });
}

export async function readRoutines(
  db: PrismaClient,
  userId: string,
  on: string,
  after: string | undefined,
  now: Date,
) {
  const day = dateValue(on);
  const rows = await db.routine.findMany({
    where: { userId, ...(after && { id: { gt: after } }) },
    orderBy: { id: "asc" },
    take: pageSize + 1,
    include: {
      plans: {
        where: {
          OR: [
            { until: null },
            { effectiveFrom: { lte: day }, until: { gt: day } },
          ],
        },
        orderBy: { effectiveFrom: "desc" },
        include: {
          entries: {
            where: { day },
            select: { amount: true, disposition: true },
          },
        },
      },
    },
  });
  const items = rows.slice(0, pageSize).map((row) => {
    const [latest] = row.plans;
    if (!latest) throw new Error("Missing latest routine plan");
    const selected = row.plans.find(
      (p) => p.effectiveFrom <= day && (!p.until || day < p.until),
    );
    const plan = selected ? fields(selected) : fields(latest);
    const today = localDay(now, row.timeZone);
    const scheduled = Boolean(
      selected && !selected.paused && isScheduled(plan, on),
    );
    const entry = selected?.entries[0];
    return {
      id: row.id,
      revision: row.revision,
      timeZone: row.timeZone,
      latest: fields(latest),
      effectiveFrom: dateText(latest.effectiveFrom),
      plan,
      status: scheduled
        ? dayStatus(on, today, plan.target, entry)
        : selected?.paused
          ? "paused"
          : "unscheduled",
      amount: entry?.amount ?? 0,
      canRecord: scheduled && on <= today,
    };
  });
  return { items, hasMore: rows.length > pageSize };
}
