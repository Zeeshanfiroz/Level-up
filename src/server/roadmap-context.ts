import "server-only";
import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { localDay, shiftDate } from "@/features/routines/schedule";
import {
  windows,
  weekday,
  type Work,
  type Reservation,
  type Context,
} from "@/features/roadmap/model";

const dateText = (date: Date) => date.toISOString().slice(0, 10);
const date = (day: string) => new Date(day + "T00:00:00Z");

export async function roadmapContext(
  tx: Prisma.TransactionClient,
  userId: string,
  start: string,
  now: Date,
  replan = false,
) {
  const settings = await tx.userSettings.findUnique({ where: { userId } });
  const zone = settings?.timeZone ?? "UTC",
    today = localDay(now, zone);
  const last = shiftDate(start, 6),
    weekStart = shiftDate(start, -((weekday(start) + 6) % 7));
  const end = shiftDate(last, 7 - ((weekday(last) + 6) % 7));
  const availability = windows
    .parse(settings?.availability ?? [])
    .sort((a, b) => a.from.localeCompare(b.from));
  const goals = await tx.goal.findMany({
    where: {
      userId,
      state: "active",
      start: { lte: date(last) },
      OR: [{ deadline: null }, { deadline: { gte: date(start) } }],
    },
    orderBy: [{ priority: "desc" }, { deadline: "asc" }, { id: "asc" }],
    take: 51,
    select: {
      id: true,
      title: true,
      revision: true,
      start: true,
      deadline: true,
      priority: true,
      dailyMinutes: true,
      weeklyMinutes: true,
      milestones: {
        where: { completed: false },
        orderBy: [{ due: "asc" }, { id: "asc" }],
        select: { id: true, due: true, title: true },
        take: 3,
      },
    },
  });
  const tasks = await tx.task.findMany({
    where: {
      userId,
      goalId: { in: goals.map((g) => g.id) },
      completedAt: null,
    },
    take: 101,
    orderBy: [{ priority: "desc" }, { dueDate: "asc" }, { id: "asc" }],
    select: {
      id: true,
      title: true,
      goalId: true,
      estimateMinutes: true,
      dueDate: true,
      dependencies: {
        where: { prerequisite: { completedAt: null } },
        select: { prerequisiteId: true },
        orderBy: { prerequisiteId: "asc" },
        take: 51,
      },
    },
  });
  const busy = await tx.$queryRaw<
    (Reservation & {
      id: string;
      revision: number;
      title: string;
      future: boolean;
    })[]
  >`
    WITH days AS (
      SELECT ${weekStart}::date+n AS d FROM generate_series(0,${end}::date-${weekStart}::date-1) n
    ), bounds AS (
      SELECT d,d::timestamp AT TIME ZONE ${zone} AS lo,(d+1)::timestamp AT TIME ZONE ${zone} AS hi FROM days
    )
    SELECT b.id,b.revision,b.title,b.start > ${now} AS future,b."goalId",b."taskId",d::text AS day,
      to_char(greatest(start,lo) AT TIME ZONE ${zone},'HH24:MI') AS "from",
      CASE WHEN b."end">=hi THEN '24:00' ELSE to_char(b."end" AT TIME ZONE ${zone},'HH24:MI') END AS "to",
      extract(epoch FROM least(b."end",hi)-greatest(start,lo))::float8/60 AS minutes
    FROM time_block b JOIN bounds ON b.start<hi AND b."end">lo
    WHERE b."userId"=${userId} ORDER BY d,b.start,b.id LIMIT 501`;
  const history = await tx.focusSession.groupBy({
    by: ["goalId"],
    where: {
      userId,
      status: "completed",
      goalId: { in: goals.map((g) => g.id) },
      endedAt: { gte: new Date(now.getTime() - 28 * 86400000) },
    },
    _avg: { elapsedMs: true },
    orderBy: { goalId: "asc" },
  });
  // Only single, unstarted, task-linked bookings in this week can move.
  const movable = replan
    ? busy.filter(
        (b) =>
          b.future &&
          b.day >= start &&
          b.day <= last &&
          b.to !== "24:00" &&
          b.taskId &&
          tasks.some((t) => t.id === b.taskId && t.goalId === b.goalId) &&
          busy.filter((other) => other.taskId === b.taskId).length === 1,
      )
    : [];
  const fixed = busy.filter((b) => !movable.includes(b));
  const byGoal: Work[][] = [];
  for (const goal of goals) {
    const work: Work[] = [];
    byGoal.push(work);
    const assigned = tasks.filter((t) => t.goalId === goal.id);
    const historical = history.find((row) => row.goalId === goal.id)?._avg
      ?.elapsedMs;
    const estimate = historical
      ? Math.max(5, Math.min(120, Math.ceil(historical / 300000) * 5))
      : 30;
    const defaults = {
      goalId: goal.id,
      earliest: dateText(goal.start),
      latest: goal.deadline ? dateText(goal.deadline) : last,
      daily: goal.dailyMinutes,
      weekly: goal.weeklyMinutes,
    };
    const latest = (due: Date | null) =>
      due && dateText(due) < defaults.latest ? dateText(due) : defaults.latest;
    for (const task of assigned) {
      if (fixed.some((b) => b.taskId === task.id && b.day >= start)) continue;
      const original = movable.find((b) => b.taskId === task.id);
      work.push({
        ...defaults,
        latest: latest(task.dueDate),
        key: task.id,
        taskId: task.id,
        title: original?.title ?? task.title,
        minutes:
          original?.minutes ??
          task.estimateMinutes ??
          Math.min(estimate, goal.dailyMinutes ?? estimate),
        after: task.dependencies.map((link) => link.prerequisiteId),
      });
    }
    if (!assigned.length) {
      const roadmap = goal.milestones.length
        ? goal.milestones
        : [
            {
              id: goal.id,
              due: null,
              title: ("Define the next step for " + goal.title).slice(0, 120),
            },
          ];
      for (const item of roadmap) {
        if (
          busy.some((b) => b.goalId === goal.id && b.day >= start && !b.taskId)
        )
          break;
        work.push({
          ...defaults,
          latest: latest(item.due),
          key: "step/" + item.id,
          taskId: null,
          title: item.title,
          minutes: Math.min(estimate, goal.dailyMinutes ?? estimate),
          after: [],
        });
      }
    }
  }
  // Give each goal a turn before planning another task for the same goal.
  const work: Work[] = [];
  const rounds = Math.max(0, ...byGoal.map((group) => group.length));
  for (let turn = 0; turn < rounds; turn++) {
    for (const group of byGoal) {
      const item = group[turn];
      if (item) work.push(item);
    }
  }
  const capacity = settings?.dailyMinutes ?? 60;
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const context: Context = {
    start,
    today,
    now: clock,
    capacity,
    availability,
    busy: fixed,
    work,
  };
  const hash = createHash("sha256")
    .update(
      JSON.stringify({
        goals,
        tasks,
        availability,
        zone,
        busy: busy.map((b) => [
          b.id,
          b.revision,
          b.taskId,
          b.day,
          b.from,
          b.to,
          b.minutes,
          b.goalId,
        ]),
        moving: movable.map((b) => b.id),
        capacity,
        work,
      }),
    )
    .digest("hex");
  return {
    context,
    movable,
    zone,
    hash,
    tooLarge:
      goals.length > 50 ||
      tasks.length > 100 ||
      busy.length > 500 ||
      tasks.some((t) => t.dependencies.length > 50),
  };
}
