import "server-only";
import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import {
  challengeInput,
  scheduleChange,
  slotList,
} from "@/features/challenges/model";
import { practiceInput, practiceDetails } from "@/features/challenges/trackers";
import { shiftDate } from "@/features/routines/schedule";

export async function createChallenge(
  db: PrismaClient,
  userId: string,
  input: unknown,
) {
  const parsed = challengeInput.safeParse(input);
  if (!parsed.success) return false;
  const { id, start, mode, title, days, daysPlan, tasks, slots, targets } =
    parsed.data;
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    const previous = await tx.goal.findUnique({
      where: { id },
      select: { userId: true, challenge: { select: { mode: true } } },
    });
    if (previous)
      return previous.userId === userId && previous.challenge?.mode === mode;
    await tx.goal.create({
      data: {
        id,
        userId,
        start: new Date(start),
        title,
        deadline: new Date(shiftDate(start, days - 1)),
        ...(daysPlan.length
          ? {
              milestones: {
                createMany: {
                  data: daysPlan.map((m) => ({
                    title: m.title,
                    due: new Date(shiftDate(start, m.day - 1)),
                  })),
                },
              },
            }
          : {}),
        ...(targets.length
          ? {
              measures: {
                createMany: {
                  data: targets.map((t) => ({ ...t, id: randomUUID() })),
                },
              },
            }
          : {}),
        challenge: {
          create: { days, mode, schedules: { create: { revision: 1, slots } } },
        },
      },
    });
    if (tasks.length)
      await tx.task.createMany({
        data: tasks.map((t) => ({
          userId,
          goalId: id,
          title: t.title,
          dueDate: new Date(shiftDate(start, t.day - 1)),
        })),
      });
    return true;
  });
}

export async function reviseSchedule(
  db: PrismaClient,
  userId: string,
  input: unknown,
) {
  const parsed = scheduleChange.safeParse(input);
  if (!parsed.success) return false;
  const { id, revision, slots } = parsed.data;
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    const latest = await tx.scheduleVersion.findFirst({
      where: { goalId: id, challenge: { goal: { userId } } },
      orderBy: { revision: "desc" },
      select: { revision: true },
    });
    if (!latest || latest.revision !== revision) return false;
    await tx.scheduleVersion.create({
      data: { goalId: id, revision: revision + 1, slots },
    });
    return true;
  });
}

export async function recordPractice(
  db: PrismaClient,
  userId: string,
  input: unknown,
  today: string,
) {
  const parsed = practiceInput.safeParse(input);
  if (!parsed.success || parsed.data.day > today) return false;
  const { day, goalId, id, title, details } = parsed.data;
  const date = new Date(day);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    const goal = await tx.goal.findFirst({
      where: {
        userId,
        id: goalId,
        start: { lte: date },
        challenge: { mode: "job_ready" },
      },
      select: { id: true },
    });
    if (!goal) return false;
    const existing = await tx.practiceEntry.findUnique({
      where: { id },
      select: { goalId: true },
    });
    if (existing) return existing.goalId === goalId;
    await tx.practiceEntry.create({
      data: { id, goalId, title, day: date, details },
    });
    return true;
  });
}

export async function readChallenge(
  db: PrismaClient,
  userId: string,
  goalId: string,
  after?: string,
) {
  const challenge = await db.challenge.findFirst({
    where: { goalId, goal: { userId } },
    select: {
      mode: true,
      days: true,
      goal: {
        select: { title: true, start: true, deadline: true, state: true },
      },
      schedules: {
        orderBy: { revision: "desc" },
        take: 10,
        select: { revision: true, slots: true },
      },
    },
  });
  if (!challenge) return null;
  if (
    after &&
    !(await db.practiceEntry.findUnique({
      where: { id: after, goalId },
      select: { id: true },
    }))
  )
    return null;
  const entries = await db.practiceEntry.findMany({
    where: { goalId, challenge: { goal: { userId } } },
    orderBy: [{ day: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    take: 26,
    ...(after ? { cursor: { id: after }, skip: 1 } : {}),
  });
  return {
    ...challenge,
    schedules: challenge.schedules.map((v) => ({
      ...v,
      slots: slotList.parse(v.slots),
    })),
    entries: entries
      .slice(0, 25)
      .map((e) => ({ ...e, details: practiceDetails.parse(e.details) })),
    hasMore: entries.length > 25,
  };
}

// Each platform and problem counts once, using the latest journal status in the selected dates.
export async function topicCoverage(
  db: Pick<PrismaClient, "$queryRaw">,
  userId: string,
  from: string,
  to: string,
  goalId: string | null = null,
) {
  return db.$queryRaw<{ topic: string; total: number; solved: number }[]>`
    WITH latest AS (
      SELECT DISTINCT ON (lower(p.details->>'platform'),lower(p.title))
        lower(p.details->>'topic') AS topic,p.details->>'status' AS status
      FROM practice_entry p JOIN goal g ON g.id=p."goalId"
      WHERE g."userId"=${userId} AND (${goalId}::uuid IS NULL OR g.id=${goalId}::uuid)
        AND p.details->>'kind'='dsa' AND p.day BETWEEN ${from}::date AND ${to}::date
      ORDER BY lower(p.details->>'platform'),lower(p.title),p.day DESC,p."createdAt" DESC,p.id DESC
    )
    SELECT topic,count(*)::int AS total,count(*) FILTER (WHERE status='solved')::int AS solved
    FROM latest GROUP BY topic ORDER BY total DESC,topic LIMIT 51`;
}
