import "server-only";
import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { writePlanTask, taskDateAllowed } from "./plan-tasks";
import {
  guestImport,
  taskFields,
  type TaskFields,
  type TaskListRow,
  type TaskSearch,
} from "@/features/tasks/model";

type TasksDatabase = Pick<PrismaClient, "task">;
const pageSize = 25;

function taskData(input: TaskFields) {
  const fields = taskFields.parse(input);
  return {
    ...fields,
    tags: [...new Set(fields.tags)],
    category: fields.category || null,
    dueDate: fields.dueDate ? new Date(fields.dueDate + "T00:00:00Z") : null,
  };
}

export async function listTasks(
  db: TasksDatabase,
  userId: string,
  query: TaskSearch,
) {
  const literalSearch = query.q.replace(/[\\%_]/g, "\\$&");
  const rows = await db.task.findMany({
    where: {
      userId,
      ...(query.status === "open" && { completedAt: null }),
      ...(query.status === "complete" && { completedAt: { not: null } }),
      AND: [
        ...(query.q
          ? [
              {
                OR: [
                  {
                    title: {
                      contains: literalSearch,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    category: {
                      equals: literalSearch,
                      mode: "insensitive" as const,
                    },
                  },
                  { tags: { has: query.q } },
                ],
              },
            ]
          : []),
        ...(query.before && query.cursor
          ? [
              {
                OR: [
                  { createdAt: { lt: new Date(query.before) } },
                  {
                    createdAt: new Date(query.before),
                    id: { lt: query.cursor },
                  },
                ],
              },
            ]
          : []),
      ],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: pageSize + 1,
    select: {
      id: true,
      title: true,
      priority: true,
      category: true,
      tags: true,
      dueDate: true,
      estimateMinutes: true,
      subtasks: {
        orderBy: { position: "asc" },
        select: { id: true, title: true, completed: true },
      },
      completedAt: true,
      createdAt: true,
    },
  });
  const items: TaskListRow[] = rows.slice(0, pageSize).map((row) => ({
    ...row,
    dueDate: row.dueDate?.toISOString().slice(0, 10) ?? null,
    completedAt: row.completedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  }));
  return { items, hasMore: rows.length > pageSize };
}

export async function createTask(
  db: TasksDatabase,
  userId: string,
  input: TaskFields,
) {
  return db.task.create({
    data: { ...taskData(input), userId },
    select: { id: true },
  });
}

export async function editTask(
  db: PrismaClient | Prisma.TransactionClient,
  userId: string,
  id: string,
  input: TaskFields,
) {
  const data = taskData(input);
  return writePlanTask(
    db,
    userId,
    async (tx) =>
      (
        await tx.task.updateMany({
          where: {
            id,
            userId,
            ...(data.dueDate && taskDateAllowed(data.dueDate)),
          },
          data,
        })
      ).count,
  );
}

export async function setTaskCompletion(
  db: TasksDatabase,
  userId: string,
  id: string,
  complete: boolean,
  expectedUpdate?: Date,
) {
  return db.task.updateMany({
    where: {
      id,
      userId,
      ...(expectedUpdate && { updatedAt: expectedUpdate }),
      completedAt: complete ? null : { not: null },
      ...(complete && {
        dependencies: { none: { prerequisite: { completedAt: null } } },
      }),
    },
    data: { completedAt: complete ? new Date() : null },
  });
}

export async function deleteTask(
  db: TasksDatabase,
  userId: string,
  id: string,
) {
  return (await db.task.deleteMany({ where: { id, userId } })).count;
}

export async function importGuestTasks(
  db: TasksDatabase,
  userId: string,
  input: unknown,
) {
  const tasks = guestImport.parse(input);
  const result = await db.task.createMany({
    data: tasks.map((task) => ({
      userId,
      guestId: task.id,
      title: task.title,
    })),
    skipDuplicates: true,
  });
  return result.count;
}
