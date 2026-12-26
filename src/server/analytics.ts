import "server-only";
import { topicCoverage } from "./challenges";
import { rewardSummary } from "./rewards";
import type { PrismaClient } from "@/generated/prisma/client";
import { localDay, shiftDate } from "@/features/routines/schedule";
import { dailyActivity } from "./activity";

type GoalActivity = {
  id: string;
  title: string;
  state: string;
  planned: number;
  actual: number;
  milestones: number;
  done: number;
};

export function readAnalytics(
  db: PrismaClient,
  userId: string,
  zone: string,
  now: Date,
  days: 7 | 30,
) {
  const today = localDay(now, zone);
  return db.$transaction(
    async (tx) => {
      const { rows, first } = await dailyActivity(
        tx,
        userId,
        today,
        zone,
        days,
      );
      const until = shiftDate(today, 1);
      const goals = await tx.$queryRaw<GoalActivity[]>`
      WITH bounds AS (
        SELECT ${first}::timestamp AT TIME ZONE ${zone} AS lo,${until}::timestamp AT TIME ZONE ${zone} AS hi
      ), planned AS (
        SELECT "goalId",sum(extract(epoch FROM least("end",hi)-greatest(start,lo))*1000) AS ms
        FROM time_block,bounds WHERE "userId"=${userId} AND start<hi AND "end">lo GROUP BY "goalId"
      ), actual AS (
        SELECT "goalId",sum("elapsedMs") AS ms FROM focus_session,bounds
        WHERE "userId"=${userId} AND status='completed' AND "endedAt">=lo AND "endedAt"<hi GROUP BY "goalId"
      )
      SELECT g.id,g.title,g.state,COALESCE(p.ms,0)::float8 AS planned,COALESCE(a.ms,0)::float8 AS actual,
        (SELECT count(*)::int FROM milestone WHERE "goalId"=g.id) AS milestones,
        (SELECT count(*)::int FROM milestone WHERE "goalId"=g.id AND completed) AS done
      FROM goal g LEFT JOIN planned p ON p."goalId"=g.id LEFT JOIN actual a ON a."goalId"=g.id
      WHERE g."userId"=${userId} AND (g.state='active' OR p.ms IS NOT NULL OR a.ms IS NOT NULL)
      ORDER BY actual DESC,planned DESC,g.priority DESC,g.id LIMIT 51`;
      const subjects = await tx.$queryRaw<
        { subject: string; actual: number }[]
      >`
      SELECT subject,sum("elapsedMs")::float8 AS actual FROM focus_session
      WHERE "userId"=${userId} AND status='completed'
        AND "endedAt">=(${first}::timestamp AT TIME ZONE ${zone})
        AND "endedAt"<(${until}::timestamp AT TIME ZONE ${zone})
      GROUP BY subject ORDER BY actual DESC,subject LIMIT 21`;
      const rewards = await rewardSummary(tx, userId, today);
      const notes = await tx.dailyNote.findMany({
        where: {
          userId,
          day: { gte: new Date(first), lte: new Date(today) },
          body: { not: "" },
        },
        orderBy: { day: "desc" },
        take: days,
        select: { day: true, body: true },
      });
      const coverage = await topicCoverage(tx, userId, first, today);
      return { rows, goals, subjects, today, first, rewards, coverage, notes };
    },
    { isolationLevel: "RepeatableRead" },
  );
}

export function readOverview(
  db: PrismaClient,
  userId: string,
  zone: string,
  now: Date,
) {
  const today = localDay(now, zone);
  return db.$transaction(
    async (tx) => {
      const { rows, missions } = await dailyActivity(
        tx,
        userId,
        today,
        zone,
        7,
      );
      const day = rows.at(-1);
      if (!day) throw Error("Workspace unavailable");
      const blocks = await tx.$queryRaw<
        {
          id: string;
          start: Date;
          end: Date;
          title: string;
          taskId: string | null;
        }[]
      >`
      SELECT id,start,"end",title,"taskId" FROM time_block
      WHERE "userId"=${userId} AND start<(${shiftDate(today, 1)}::timestamp AT TIME ZONE ${zone})
        AND "end">(${today}::timestamp AT TIME ZONE ${zone})
      ORDER BY start,id LIMIT 11`;
      const activeFocus = await tx.focusSession.findFirst({
        where: { userId, endedAt: null },
        select: { subject: true },
      });
      const tasks = await tx.task.findMany({
        where: {
          userId,
          completedAt: null,
          OR: [
            { dueDate: { lte: new Date(today) } },
            { dueDate: null },
            { id: { in: blocks.flatMap((b) => (b.taskId ? [b.taskId] : [])) } },
          ],
          AND: [
            {
              OR: [
                { goalId: null },
                { goal: { state: "active", start: { lte: new Date(today) } } },
              ],
            },
          ],
          dependencies: { none: { prerequisite: { completedAt: null } } },
        },
        orderBy: [
          { priority: "desc" },
          { dueDate: "asc" },
          { createdAt: "asc" },
          { id: "asc" },
        ],
        take: 5,
        select: {
          id: true,
          title: true,
          dueDate: true,
          priority: true,
          updatedAt: true,
        },
      });
      const goals = await tx.goal.findMany({
        where: { userId, state: "active" },
        orderBy: [{ deadline: "asc" }, { priority: "desc" }, { id: "asc" }],
        select: { id: true, title: true, deadline: true },
        take: 5,
      });
      const deadlines = await tx.milestone.findMany({
        where: {
          goal: { userId, state: "active" },
          completed: false,
          due: { gte: new Date(today) },
        },
        select: { id: true, goalId: true, title: true, due: true },
        orderBy: [{ due: "asc" }, { id: "asc" }],
        take: 3,
      });
      const note = await tx.dailyNote.findUnique({
        where: { userId_day: { userId, day: new Date(today) } },
        select: { body: true, revision: true },
      });
      return {
        rows,
        missions,
        day,
        today,
        tasks,
        goals,
        deadlines,
        blocks,
        activeFocus,
        note,
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
}
