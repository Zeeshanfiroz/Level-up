import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import { getDatabase } from "@/server/db";
import {
  createTask,
  deleteTask,
  editTask,
  importGuestTasks,
  listTasks,
  setTaskCompletion,
} from "@/server/tasks";
import type { TaskFields } from "@/features/tasks/model";

const db = getDatabase();
afterAll(() => db.$disconnect());
const fields: TaskFields = {
  title: "Review 100% of notes",
  priority: "normal",
  category: "Study",
  tags: ["review"],
  dueDate: "2028-02-29",
  estimateMinutes: 30,
};

it("scopes task operations, searches literal titles, and preserves the original completion timestamp", async () => {
  const rollback = new Error("rollback fixtures");
  await expect(
    db.$transaction(async (tx) => {
      const a = randomUUID(),
        b = randomUUID();
      for (const id of [a, b])
        await tx.user.create({
          data: { id, email: id + "@example.invalid", name: "Test" },
        });
      const { id } = await createTask(tx, a, fields);
      await createTask(tx, a, { ...fields, title: "Other notes" });
      expect(
        (await listTasks(tx, a, { q: "%", status: "all" })).items,
      ).toMatchObject([{ id, ...fields }]);
      expect(
        (await listTasks(tx, b, { q: "", status: "all" })).items,
      ).toHaveLength(0);
      expect(await editTask(tx, b, id, { ...fields, title: "Changed" })).toBe(
        0,
      );
      expect(await deleteTask(tx, b, id)).toBe(0);
      expect((await setTaskCompletion(tx, b, id, true)).count).toBe(0);
      expect((await setTaskCompletion(tx, a, id, true)).count).toBe(1);
      const done = await listTasks(tx, a, { q: "review", status: "complete" });
      expect((await setTaskCompletion(tx, a, id, true)).count).toBe(0);
      expect(
        await listTasks(tx, a, { q: "review", status: "complete" }),
      ).toEqual(done);
      expect((await setTaskCompletion(tx, a, id, false)).count).toBe(1);
      const guest = [{ id: "old-id", title: "Browser task", completed: true }];
      expect(await importGuestTasks(tx, a, guest)).toBe(1);
      expect(await importGuestTasks(tx, a, guest)).toBe(0);
      expect(await importGuestTasks(tx, b, guest)).toBe(1);
      expect(
        (await listTasks(tx, a, { q: "Browser task", status: "open" })).items,
      ).toHaveLength(1);
      throw rollback;
    }),
  ).rejects.toBe(rollback);
});
