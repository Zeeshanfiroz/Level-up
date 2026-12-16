import { randomUUID } from "node:crypto";
import { afterAll, it, expect } from "vitest";
import { getDatabase } from "@/server/db";
import {
  changeDependency,
  reviseRoadmap,
  saveAvailability,
} from "@/server/roadmap";
import { steps } from "@/features/roadmap/model";
import { setTaskCompletion } from "@/server/tasks";
import { saveBlock } from "@/server/planning";

const db = getDatabase();
afterAll(() => db.$disconnect());
it("serializes prerequisites, keeps edits and applies a current multi-goal plan exactly once", async () => {
  const userId = randomUUID(),
    other = randomUUID();
  const now = new Date("2026-02-01T10:00:00Z"),
    start = "2026-02-02";
  await db.user.createMany({
    data: [userId, other].map((id) => ({
      id,
      name: "Test",
      email: id + "@example.invalid",
    })),
  });
  try {
    const makeGoal = (title: string) =>
      db.goal.create({ data: { title, start: now, userId } });
    const g1 = await makeGoal("Languages"),
      g2 = await makeGoal("Fitness");
    const task = (title: string, goalId: string) =>
      db.task.create({ data: { title, userId, goalId, estimateMinutes: 30 } });
    const a = await task("Read", g1.id),
      b = await task("Walk", g2.id);
    expect(await changeDependency(db, other, b.id, a.id, false)).toBeTruthy();
    expect(await changeDependency(db, userId, b.id, a.id, false)).toBeNull();
    expect(await changeDependency(db, userId, a.id, b.id, false)).toContain(
      "cycle",
    );
    expect((await setTaskCompletion(db, userId, b.id, true)).count).toBe(0);
    const availability = [1, 2].map((weekday) => ({
      weekday,
      from: "09:00",
      to: "12:00",
    }));
    expect(await saveAvailability(db, userId, availability, 0)).toBeNull();
    expect(await saveAvailability(db, userId, [], 0)).toBeTruthy();
    const initial = {
      action: "generate" as const,
      start,
      version: 0,
      items: [],
    };
    expect(await reviseRoadmap(db, userId, initial, now)).toBeNull();
    const version = async (n: number) =>
      steps.parse(
        (
          await db.planVersion.findUniqueOrThrow({
            where: { userId_version: { userId, version: n } },
          })
        ).items,
      );
    const first = await version(1);
    expect(first.map((s) => s.taskId)).toEqual([a.id, b.id]);
    expect(await db.timeBlock.count({ where: { userId } })).toBe(0);
    const edits = first.map((s) =>
      s.taskId === a.id
        ? { ...s, title: "Read outside", from: "10:00", to: "10:30" }
        : s,
    );
    expect(
      await reviseRoadmap(
        db,
        userId,
        { ...initial, version: 1, items: edits, action: "save" },
        now,
      ),
    ).toBeNull();
    expect(
      await reviseRoadmap(
        db,
        userId,
        { ...initial, version: 2, items: await version(2) },
        now,
      ),
    ).toBeNull();
    const regenerated = await version(3);
    expect(regenerated).toMatchObject([
      { title: "Read outside", edited: true, from: "10:00" },
      { title: "Walk", from: "10:30" },
    ]);
    expect((await version(1))[0]?.title).toBe("Read");
    const approve = {
      action: "approve" as const,
      start,
      version: 3,
      items: regenerated,
    };
    expect(await reviseRoadmap(db, other, approve, now)).toBeTruthy();
    await saveBlock(db, userId, "UTC", {
      id: randomUUID(),
      goalId: null,
      title: "Call",
      start: start + "T09:00",
      end: start + "T09:30",
      revision: null,
    });
    expect(await reviseRoadmap(db, userId, approve, now)).toContain("changed");
    expect(await db.timeBlock.count({ where: { userId } })).toBe(1);
    expect(
      await reviseRoadmap(db, userId, { ...approve, action: "generate" }, now),
    ).toBeNull();
    const prepared = await version(4);
    expect(prepared.map((s) => s.day)).toEqual([start, "2026-02-03"]);
    const final = { ...approve, version: 4, items: prepared };
    const results = await Promise.all([
      reviseRoadmap(db, userId, final, now),
      reviseRoadmap(db, userId, final, now),
    ]);
    expect(results.filter((r) => r === null)).toHaveLength(1);
    expect(await db.timeBlock.count({ where: { userId } })).toBe(3);
    expect(
      await db.planVersion.count({ where: { userId, status: "approved" } }),
    ).toBe(1);
    expect((await setTaskCompletion(db, userId, a.id, true)).count).toBe(1);
    expect((await setTaskCompletion(db, userId, b.id, true)).count).toBe(1);
  } finally {
    await db.user.deleteMany({ where: { id: { in: [userId, other] } } });
  }
});
