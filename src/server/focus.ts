import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import {
  elapsedAt,
  type FocusStart,
  type FocusChange,
} from "@/features/focus/model";
import { localDay } from "@/features/routines/schedule";

export async function startFocus(
  db: PrismaClient,
  userId: string,
  input: FocusStart,
  now = () => new Date(),
) {
  return db.$transaction(async (tx) => {
    // Serialize new sessions per account, including requests from other devices.
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    const existing = await tx.focusSession.findUnique({
      where: { id: input.id, userId },
      select: { id: true },
    });
    if (existing) return "already-saved";
    if (
      await tx.focusSession.findFirst({
        where: { userId, endedAt: null },
        select: { id: true },
      })
    )
      return "busy";
    const task = input.taskId
      ? await tx.task.findUnique({
          where: { id: input.taskId, userId },
          select: { goalId: true },
        })
      : null;
    if (input.taskId && !task) return "unavailable";
    if (input.goalId && task?.goalId && task.goalId !== input.goalId)
      return "goal-conflict";
    const goalId = input.goalId ?? task?.goalId ?? null;
    if (
      goalId &&
      !(await tx.goal.findUnique({
        where: { id: goalId, userId },
        select: { id: true },
      }))
    )
      return "unavailable";
    const startedAt = now();
    const targetMs =
      input.mode === "stopwatch"
        ? null
        : (input.mode === "pomodoro" ? 25 : input.minutes) * 60_000;
    await tx.focusSession.create({
      data: {
        id: input.id,
        userId,
        mode: input.mode,
        taskId: input.taskId,
        goalId,
        subject: input.subject,
        targetMs,
        breakMinutes: input.breakMinutes,
        startedAt,
        runningSince: startedAt,
        status: "running",
      },
    });
    return "started";
  });
}

export async function updateFocus(
  db: PrismaClient,
  userId: string,
  input: FocusChange,
  timeZone: string,
  now = () => new Date(),
) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM focus_session WHERE id=${input.id}::uuid AND "userId"=${userId} FOR UPDATE`;
    const session = await tx.focusSession.findUnique({
      where: { id: input.id, userId },
    });
    if (!session) return "unavailable";
    if (session.endedAt) return "already-saved";
    if (session.revision !== input.revision) return "changed";
    const at = now();
    const elapsedMs = elapsedAt(session, at.getTime());
    const { action } = input;
    if (action === "note") {
      await tx.focusSession.update({
        where: { id: session.id, userId },
        data: { note: input.note ?? session.note, revision: { increment: 1 } },
      });
      return "noted";
    }
    if (
      (action === "resume" && session.status !== "paused") ||
      (action === "pause" && session.status !== "running")
    )
      return "changed";
    if (action === "finish" && elapsedMs < (session.targetMs ?? 1000))
      return "early";
    const status = {
      pause: "paused",
      resume: "running",
      cancel: "cancelled",
      finish: "completed",
    }[action];
    const terminal = action === "finish" || action === "cancel";
    await tx.focusSession.update({
      where: { id: session.id, userId },
      data: {
        elapsedMs,
        status,
        runningSince: action === "resume" ? at : null,
        endedAt: terminal ? at : null,
        revision: { increment: 1 },
        note: input.note ?? session.note,
      },
    });
    if (action === "finish") {
      await tx.earnedAchievement.createMany({
        data: [{ userId, key: "first_focus" }],
        skipDuplicates: true,
      });
      if (elapsedMs >= 60_000) {
        const day = localDay(at, timeZone);
        await tx.$queryRaw`SELECT reconcile_levelup_reward(${userId},${"focus/" + session.id},${day}::date,10,true) IS NULL AS reconciled`;
      }
    }
    return status;
  });
}

export async function readFocus(db: PrismaClient, userId: string) {
  const [active, history, tasks, subjects, goals] = await db.$transaction(
    [
      db.focusSession.findFirst({
        where: { userId, endedAt: null },
        select: {
          id: true,
          subject: true,
          mode: true,
          revision: true,
          elapsedMs: true,
          runningSince: true,
          targetMs: true,
          breakMinutes: true,
          note: true,
          task: { select: { title: true } },
          goal: { select: { title: true } },
        },
      }),
      db.focusSession.findMany({
        where: { userId, endedAt: { not: null } },
        orderBy: [{ endedAt: "desc" }, { id: "desc" }],
        take: 30,
        select: {
          id: true,
          subject: true,
          mode: true,
          elapsedMs: true,
          status: true,
          endedAt: true,
          note: true,
          breakMinutes: true,
          task: { select: { title: true } },
          goal: { select: { title: true } },
        },
      }),
      db.task.findMany({
        where: { userId, completedAt: null },
        orderBy: [{ dueDate: "asc" }, { id: "asc" }],
        take: 100,
        select: { id: true, title: true },
      }),
      db.focusSession.groupBy({
        by: ["subject"],
        where: { userId, status: "completed" },
        _sum: { elapsedMs: true },
        orderBy: [{ _sum: { elapsedMs: "desc" } }, { subject: "asc" }],
        take: 20,
      }),
      db.goal.findMany({
        where: { userId, state: "active" },
        select: { id: true, title: true },
        orderBy: [{ deadline: "asc" }, { id: "asc" }],
        take: 100,
      }),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  return { active, history, tasks, subjects, goals };
}
