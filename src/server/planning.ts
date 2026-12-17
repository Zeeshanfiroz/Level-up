import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import {
  blockInput,
  goalInput,
  milestoneInput,
  milestoneProgress,
  type BlockInput,
  type GoalInput,
} from "@/features/planning/model";
import { shiftDate } from "@/features/routines/schedule";
import { countDays } from "@/features/planning/dates";
import { writePlanTask } from "./plan-tasks";
import { windows, withinAvailability } from "@/features/roadmap/model";
import type { z } from "zod";

const asDate = (day: string) => new Date(day + "T00:00:00Z");
export async function saveGoal(
  db: PrismaClient,
  userId: string,
  input: GoalInput,
) {
  const {
    id,
    start,
    deadline,
    description,
    state,
    priority,
    revision,
    ...fields
  } = goalInput.parse(input);
  const data = {
    ...fields,
    start: asDate(start),
    deadline: deadline ? asDate(deadline) : null,
    ...(description !== undefined && { description }),
    ...(state && { state }),
    ...(priority && { priority }),
  };
  return db.$transaction(async (tx) => {
    // Serializes date-range edits with milestone creation, including on a new goal.
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    const existing = await tx.goal.findUnique({
      where: { id },
      select: {
        userId: true,
        revision: true,
        start: true,
        deadline: true,
        challenge: { select: { mode: true } },
      },
    });
    if (existing && existing.userId !== userId) return false;
    if (revision !== undefined && existing?.revision !== revision) return false;
    if (existing) {
      const outside = await tx.milestone.findFirst({
        where: {
          goalId: id,
          OR: [
            { due: { lt: data.start } },
            ...(data.deadline ? [{ due: { gt: data.deadline } }] : []),
          ],
        },
        select: { id: true },
      });
      if (outside) return false;
      if (
        existing.challenge?.mode === "personal" &&
        (existing.start.getTime() !== data.start.getTime() ||
          existing.deadline?.getTime() !== data.deadline?.getTime())
      ) {
        const outsideTask = await tx.task.findFirst({
          where: {
            userId,
            goalId: id,
            OR: [
              { dueDate: { lt: data.start } },
              ...(data.deadline ? [{ dueDate: { gt: data.deadline } }] : []),
            ],
          },
          select: { id: true },
        });
        if (outsideTask) return false;
        const days = deadline && countDays(start, deadline);
        if (days)
          await tx.challenge.update({ where: { goalId: id }, data: { days } });
      }
      await tx.goal.update({ where: { id, userId }, data });
    } else {
      await tx.goal.create({ data: { ...data, id, userId } });
    }
    return true;
  });
}
export async function addMilestone(
  db: PrismaClient,
  userId: string,
  input: z.infer<typeof milestoneInput>,
) {
  const { id, goalId, title, due } = milestoneInput.parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    const goal = await tx.goal.findFirst({
      where: {
        id: goalId,
        userId,
        start: { lte: asDate(due) },
        OR: [{ deadline: null }, { deadline: { gte: asDate(due) } }],
      },
      select: { id: true },
    });
    if (!goal) return false;
    const existing = await tx.milestone.findUnique({
      where: { id },
      select: { goalId: true },
    });
    if (existing && existing.goalId !== goalId) return false;
    await tx.milestone.upsert({
      where: { id },
      update: { title, due: asDate(due) },
      create: { id, title, goalId, due: asDate(due) },
    });
    return true;
  });
}
export function checkMilestone(
  db: PrismaClient,
  userId: string,
  id: string,
  completed: boolean,
) {
  return db.milestone.updateMany({
    where: { id, goal: { userId } },
    data: { completed },
  });
}
export async function linkGoal(
  db: PrismaClient,
  userId: string,
  goalId: string,
  kind: "task" | "routine",
  id: string,
  link: boolean,
) {
  return writePlanTask(db, userId, async (tx) => {
    const goal = await tx.goal.findUnique({
      where: { id: goalId, userId },
      select: {
        id: true,
        start: true,
        deadline: true,
        challenge: { select: { mode: true } },
      },
    });
    if (!goal) return false;
    const where = { id, userId, ...(!link && { goalId }) },
      data = { goalId: link ? goalId : null };
    return (
      (kind === "task"
        ? await tx.task.updateMany({
            where: {
              ...where,
              ...(link &&
                goal.challenge?.mode === "personal" && {
                  OR: [
                    { dueDate: null },
                    {
                      dueDate: {
                        gte: goal.start,
                        ...(goal.deadline && { lte: goal.deadline }),
                      },
                    },
                  ],
                }),
            },
            data,
          })
        : await tx.routine.updateMany({ where, data })
      ).count === 1
    );
  });
}
export async function readGoals(
  db: PrismaClient,
  userId: string,
  after?: string,
) {
  const rows = await db.goal.findMany({
    where: { userId, ...(after && { id: { gt: after } }) },
    orderBy: { id: "asc" },
    take: 21,
    include: {
      _count: { select: { tasks: true, routines: true, milestones: true } },
    },
  });
  const counts = await db.milestone.groupBy({
    by: ["goalId"],
    where: { goalId: { in: rows.map((row) => row.id) }, completed: true },
    _count: true,
  });
  return {
    items: rows.slice(0, 20).map((row) => ({
      ...row,
      progress: milestoneProgress(
        counts.find((count) => count.goalId === row.id)?._count ?? 0,
        row._count.milestones,
      ),
    })),
    hasMore: rows.length > 20,
  };
}
export async function saveBlock(
  db: PrismaClient,
  userId: string,
  timeZone: string,
  input: BlockInput,
) {
  const data = blockInput.parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    const [times] = await tx.$queryRaw<
      { start: Date; end: Date; valid: boolean }[]
    >`
      SELECT s AS start, e AS end,
        (s AT TIME ZONE ${timeZone})=${data.start}::timestamp AND
        (e AT TIME ZONE ${timeZone})=${data.end}::timestamp AS valid
      FROM (SELECT ${data.start}::timestamp AT TIME ZONE ${timeZone} AS s,
                   ${data.end}::timestamp AT TIME ZONE ${timeZone} AS e) t`;
    if (!times?.valid || times.end <= times.start)
      return "Choose a valid local time. The clock changes during this interval.";
    if (
      data.goalId &&
      !(await tx.goal.findUnique({
        where: { id: data.goalId, userId },
        select: { id: true },
      }))
    )
      return "Goal unavailable.";
    const current = await tx.timeBlock.findUnique({
      where: { id: data.id },
      select: {
        userId: true,
        start: true,
        end: true,
        title: true,
        goalId: true,
        revision: true,
      },
    });
    if (
      current?.userId === userId &&
      current.start.getTime() === times.start.getTime() &&
      current.end.getTime() === times.end.getTime() &&
      current.title === data.title &&
      current.goalId === data.goalId
    )
      return null;
    if (
      current
        ? current.userId !== userId || current.revision !== data.revision
        : data.revision !== null
    )
      return "This block changed. Refresh and try again.";
    const preferences = await tx.userSettings.findUnique({
      where: { userId },
      select: { availability: true, dailyMinutes: true },
    });
    const available = windows.parse(preferences?.availability ?? []);
    const date = data.start.slice(0, 10);
    const budget = preferences?.dailyMinutes ?? 60;
    const overlap = await tx.timeBlock.findFirst({
      where: {
        userId,
        id: { not: data.id },
        start: { lt: times.end },
        end: { gt: times.start },
      },
      orderBy: { end: "desc" },
      select: { end: true },
    });
    if (overlap) {
      const clock = new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
      });
      const [range] = await tx.$queryRaw<
        { start: Date; end: Date }[]
      >`SELECT ${date}::date::timestamp AT TIME ZONE ${timeZone} AS start, (${date}::date + 1)::timestamp AT TIME ZONE ${timeZone} AS end`;
      if (!range) return "Time conflict. Choose another time.";
      const blocks = await tx.timeBlock.findMany({
        where: {
          userId,
          id: { not: data.id },
          start: { lt: range.end },
          end: { gt: range.start },
        },
        select: { start: true, end: true },
        orderBy: { start: "asc" },
        take: 251,
      });
      const duration = times.end.getTime() - times.start.getTime();
      const booked = blocks.reduce(
        (sum, block) =>
          sum +
          Math.min(block.end.getTime(), range.end.getTime()) -
          Math.max(block.start.getTime(), range.start.getTime()),
        0,
      );
      let candidate = times.start.getTime();
      for (const block of blocks) {
        if (block.start.getTime() >= candidate + duration) break;
        candidate = Math.max(candidate, block.end.getTime());
      }
      if (
        blocks.length <= 250 &&
        booked + duration <= budget * 60000 &&
        candidate + duration <= range.end.getTime() &&
        (!available.length ||
          (candidate + duration < range.end.getTime() &&
            withinAvailability(
              available,
              date,
              clock.format(candidate),
              clock.format(candidate + duration),
            )))
      ) {
        return (
          "Time conflict. An available slot within your daily budget is " +
          clock.format(candidate) +
          "–" +
          clock.format(candidate + duration) +
          "."
        );
      }
      return (
        "Time conflict. The overlapping block ends at " +
        clock.format(overlap.end) +
        "."
      );
    }
    if (!data.allowOverBudget) {
      const [usage] = await tx.$queryRaw<{ minutes: number }[]>`
        WITH bounds AS (
          SELECT ${date}::date::timestamp AT TIME ZONE ${timeZone} AS lo,
            (${date}::date + 1)::timestamp AT TIME ZONE ${timeZone} AS hi
        )
        SELECT COALESCE(sum(extract(epoch FROM least(b."end",hi)-greatest(b.start,lo)))/60,0)::float8 AS minutes
        FROM time_block b CROSS JOIN bounds WHERE b."userId"=${userId} AND b.id<>${data.id}::uuid AND b.start<hi AND b."end">lo`;
      if (!usage) throw new Error("Missing daily capacity");
      const minutes =
        usage.minutes + (times.end.getTime() - times.start.getTime()) / 60000;
      const warnings = [];
      if (minutes > budget)
        warnings.push(
          `This would schedule ${Math.ceil(minutes)} minutes on ${date}, above your shared ${budget}-minute budget.`,
        );
      if (
        available.length &&
        !withinAvailability(
          available,
          date,
          data.start.slice(-5),
          data.end.slice(-5),
        )
      )
        warnings.push("This is outside your availability.");
      if (warnings.length) return "Workload warning. " + warnings.join(" ");
    }
    const values = {
      title: data.title,
      start: times.start,
      end: times.end,
      goalId: data.goalId,
    };
    if (current)
      await tx.timeBlock.update({
        where: { id: data.id, userId },
        data: { ...values, revision: { increment: 1 } },
      });
    else
      await tx.timeBlock.create({ data: { id: data.id, userId, ...values } });
    return null;
  });
}
export function deleteBlock(db: PrismaClient, userId: string, id: string) {
  return db.timeBlock.deleteMany({ where: { id, userId } });
}
export async function readCalendar(
  db: PrismaClient,
  userId: string,
  day: string,
  days: number,
  timeZone: string,
) {
  const endDay = shiftDate(day, Math.min(Math.max(1, days), 31));
  const [bounds] = await db.$queryRaw<
    { start: Date; end: Date }[]
  >`SELECT ${day}::timestamp AT TIME ZONE ${timeZone} AS start, ${endDay}::timestamp AT TIME ZONE ${timeZone} AS end`;
  if (!bounds) throw new Error("Missing calendar range");
  const [blocks, tasks, milestones] = await Promise.all([
    db.timeBlock.findMany({
      where: { userId, start: { lt: bounds.end }, end: { gt: bounds.start } },
      orderBy: [{ start: "asc" }, { id: "asc" }],
      take: 251,
    }),
    db.task.findMany({
      where: { userId, dueDate: { gte: asDate(day), lt: asDate(endDay) } },
      orderBy: [{ dueDate: "asc" }, { id: "asc" }],
      select: { id: true, title: true, dueDate: true, completedAt: true },
      take: 251,
    }),
    db.milestone.findMany({
      where: {
        goal: { userId },
        due: { gte: asDate(day), lt: asDate(endDay) },
      },
      orderBy: [{ due: "asc" }, { id: "asc" }],
      select: { id: true, title: true, due: true, completed: true },
      take: 251,
    }),
  ]);
  return {
    bounds,
    blocks: blocks.slice(0, 250),
    tasks: tasks.slice(0, 250),
    milestones: milestones.slice(0, 250),
    truncated: [blocks, tasks, milestones].some((items) => items.length > 250),
  };
}
