import "server-only";
import { writePlanTask, taskDateAllowed } from "./plan-tasks";
import type { PrismaClient } from "@/generated/prisma/client";
import { localDay } from "@/features/routines/schedule";

export async function addSubtask(
  db: PrismaClient,
  userId: string,
  taskId: string,
  id: string,
  title: string,
) {
  return db.$transaction(async (tx) => {
    const parents = await tx.$queryRaw<
      { id: string }[]
    >`SELECT id FROM task WHERE id = ${taskId}::uuid AND "userId" = ${userId} FOR UPDATE`;
    if (!parents.length) return false;
    const rows = await tx.subtask.findMany({
      where: { taskId },
      select: { id: true, position: true },
    });
    if (rows.some((row) => row.id === id)) return true;
    if (rows.length >= 50) return false;
    const occupied = new Set(rows.map((row) => row.position));
    let position = 1;
    while (occupied.has(position)) position++;
    await tx.subtask.create({ data: { id, taskId, position, title } });
    return true;
  });
}

export function updateSubtask(
  db: PrismaClient,
  userId: string,
  taskId: string,
  id: string,
  completed: boolean,
) {
  return db.subtask.updateMany({
    where: { id, taskId, task: { userId } },
    data: { completed },
  });
}

export function removeSubtask(
  db: PrismaClient,
  userId: string,
  taskId: string,
  id: string,
) {
  return db.subtask.deleteMany({ where: { id, taskId, task: { userId } } });
}

export async function carryTaskToToday(
  db: PrismaClient,
  userId: string,
  id: string,
  previous: string,
  zone: string,
  now: Date,
) {
  const today = localDay(now, zone);
  if (previous >= today) return false;
  const dueDate = new Date(today + "T00:00:00Z");
  const result = await writePlanTask(db, userId, (tx) =>
    tx.task.updateMany({
      where: {
        id,
        userId,
        completedAt: null,
        dueDate: new Date(previous + "T00:00:00Z"),
        ...taskDateAllowed(dueDate),
      },
      data: { dueDate },
    }),
  );
  return result.count === 1;
}
