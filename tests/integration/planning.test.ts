import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import { getDatabase } from "@/server/db";
import {
  addMilestone,
  checkMilestone,
  linkGoal,
  readCalendar,
  readGoals,
  saveBlock,
  saveGoal,
} from "@/server/planning";

const db = getDatabase();
afterAll(() => db.$disconnect());
it("isolates linked resources and serializes overlapping reservations across concurrent requests", async () => {
  const owner = randomUUID(),
    other = randomUUID(),
    goalId = randomUUID();
  const goal = {
    id: goalId,
    title: "Placement prep",
    start: "2025-03-01",
    deadline: "2025-03-31",
    dailyMinutes: 60,
    weeklyMinutes: null,
  };
  await db.user.createMany({
    data: [owner, other].map((id) => ({
      id,
      email: id + "@example.invalid",
      name: "Synthetic",
    })),
  });
  try {
    await db.userSettings.create({
      data: { userId: owner, dailyMinutes: 150 },
    });
    expect(await saveGoal(db, owner, goal)).toBe(true);
    expect(await saveGoal(db, other, goal)).toBe(false);
    const milestone = {
      id: randomUUID(),
      goalId,
      title: "Practice",
      due: "2025-03-15",
    };
    expect(await addMilestone(db, owner, milestone)).toBe(true);
    expect(await saveGoal(db, owner, { ...goal, deadline: "2025-03-10" })).toBe(
      false,
    );
    expect((await checkMilestone(db, owner, milestone.id, true)).count).toBe(1);
    expect((await readGoals(db, owner)).items[0]?.progress).toBe(100);
    const task = await db.task.create({
      data: { title: "Review", userId: owner },
    });
    expect(await linkGoal(db, other, goalId, "task", task.id, true)).toBe(
      false,
    );
    expect(await linkGoal(db, owner, goalId, "task", task.id, true)).toBe(true);
    const zone = "America/New_York";
    const block = {
      id: randomUUID(),
      title: "Study time",
      start: "2025-03-09T09:00",
      end: "2025-03-09T10:00",
      goalId,
      revision: null,
    };
    const concurrent = await Promise.all([
      saveBlock(db, owner, zone, block),
      saveBlock(db, owner, zone, { ...block, id: randomUUID() }),
    ]);
    expect(concurrent.filter((value) => value === null)).toHaveLength(1);
    expect(concurrent.some((value) => value?.includes("10:00–11:00"))).toBe(
      true,
    );
    expect(
      concurrent.filter((value) => value?.includes("Time conflict")),
    ).toHaveLength(1);
    expect(
      await saveBlock(db, owner, zone, {
        ...block,
        id: randomUUID(),
        start: "2025-03-09T02:15",
        end: "2025-03-09T03:15",
      }),
    ).toContain("clock changes");
    expect(
      await saveBlock(db, owner, zone, {
        ...block,
        id: randomUUID(),
        start: "2025-03-09T10:00",
        end: "2025-03-09T10:30",
      }),
    ).toBeNull();
    expect(
      (await readCalendar(db, other, "2025-03-09", 1, zone)).blocks,
    ).toHaveLength(0);
    const calendar = await readCalendar(db, owner, "2025-03-09", 1, zone);
    expect(calendar.blocks).toHaveLength(2);
    expect(
      calendar.bounds.end.getTime() - calendar.bounds.start.getTime(),
    ).toBe(23 * 3600000);
  } finally {
    await db.user.deleteMany({ where: { id: { in: [owner, other] } } });
  }
});
