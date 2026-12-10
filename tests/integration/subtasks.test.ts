import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import { getDatabase } from "@/server/db";
import {
  addSubtask,
  carryTaskToToday,
  removeSubtask,
  updateSubtask,
} from "@/server/subtasks";

const db = getDatabase();
afterAll(() => db.$disconnect());
it("deduplicates checklist retries, isolates owners and carries only the reviewed due date", async () => {
  const owner = randomUUID(),
    other = randomUUID();
  await db.user.createMany({
    data: [owner, other].map((id) => ({
      id,
      email: id + "@example.invalid",
      name: "Test",
    })),
  });
  try {
    const { id } = await db.task.create({
      data: {
        userId: owner,
        title: "Checklist",
        dueDate: new Date("2025-01-01T00:00:00Z"),
      },
    });
    const child = randomUUID(),
      now = new Date("2025-01-02T20:00:00Z");
    expect(
      await Promise.all([
        addSubtask(db, owner, id, child, "First step"),
        addSubtask(db, owner, id, child, "First step"),
      ]),
    ).toEqual([true, true]);
    expect(await db.subtask.count({ where: { taskId: id } })).toBe(1);
    expect((await updateSubtask(db, other, id, child, true)).count).toBe(0);
    expect((await removeSubtask(db, other, id, child)).count).toBe(0);
    expect((await updateSubtask(db, owner, id, child, true)).count).toBe(1);
    expect(
      await carryTaskToToday(db, other, id, "2025-01-01", "Asia/Kolkata", now),
    ).toBe(false);
    expect(
      await carryTaskToToday(db, owner, id, "2025-01-01", "Asia/Kolkata", now),
    ).toBe(true);
    expect(
      await carryTaskToToday(db, owner, id, "2025-01-01", "Asia/Kolkata", now),
    ).toBe(false);
    expect(
      (
        await db.task.findUniqueOrThrow({ where: { id } })
      ).dueDate?.toISOString(),
    ).toBe("2025-01-03T00:00:00.000Z");
    await db.task.delete({ where: { id } });
    expect(await db.subtask.count({ where: { taskId: id } })).toBe(0);
  } finally {
    await db.user.deleteMany({ where: { id: { in: [owner, other] } } });
  }
});
