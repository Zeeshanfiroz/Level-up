import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import { getDatabase } from "@/server/db";
import { readRewards, setRecoveryDay } from "@/server/rewards";
import {
  createPersonalReward,
  claimPersonalReward,
} from "@/server/personal-rewards";
import { setTaskCompletion } from "@/server/tasks";
import { createRoutine, recordRoutine } from "@/server/routines";
const db = getDatabase();
afterAll(() => db.$disconnect());
it("awards once per source, preserves achievement uniqueness and reconciles corrected activity days", async () => {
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
    const task = await db.task.create({
      data: { userId: owner, title: "Review" },
    });
    const treat = { id: randomUUID(), title: "Coffee break", threshold: 10 };
    await Promise.all([
      createPersonalReward(db, owner, treat),
      createPersonalReward(db, owner, treat),
    ]);
    expect(await claimPersonalReward(db, owner, treat.id)).toBe(false);
    await Promise.all([
      setTaskCompletion(db, owner, task.id, true),
      setTaskCompletion(db, owner, task.id, true),
    ]);
    expect(await db.rewardEntry.count({ where: { userId: owner } })).toBe(1);
    expect(await claimPersonalReward(db, other, treat.id)).toBe(false);
    expect(
      await Promise.all([
        claimPersonalReward(db, owner, treat.id),
        claimPersonalReward(db, owner, treat.id),
      ]),
    ).toEqual([true, true]);
    const claimed = await db.personalReward.findUniqueOrThrow({
      where: { id: treat.id },
    });
    expect(claimed.claimedAt).toBeInstanceOf(Date);
    await Promise.all([
      setTaskCompletion(db, owner, task.id, false),
      setTaskCompletion(db, owner, task.id, false),
    ]);
    const entries = await db.rewardEntry.findMany({
      where: { userId: owner },
      orderBy: { sequence: "asc" },
    });
    expect(entries.map((row) => row.points)).toEqual([10, -10]);
    expect(entries[0]?.day).toEqual(entries[1]?.day);
    expect(await db.earnedAchievement.count({ where: { userId: owner } })).toBe(
      1,
    );
    const asOf = "2026-03-10",
      now = new Date(asOf + "T12:00:00Z");
    const routine = await createRoutine(db, owner, "UTC", {
      title: "Walk",
      kind: "habit",
      unit: "minutes",
      target: 20,
      paused: false,
      anchor: "2026-03-01",
      frequency: "daily",
      interval: 1,
      weekdays: [0, 1, 2, 3, 4, 5, 6],
    });
    const entry = {
      id: routine.id,
      day: asOf,
      amount: 20,
      disposition: "recorded" as const,
    };
    await Promise.all([
      recordRoutine(db, owner, entry, now),
      recordRoutine(db, owner, entry, now),
    ]);
    await recordRoutine(db, owner, { ...entry, day: "2026-03-08" }, now);
    expect(await readRewards(db, owner, asOf)).toMatchObject({
      xp: 20,
      current: 1,
      longest: 1,
      dailyCompletions: 1,
      weeklyCompletions: 1,
      bestDayXp: 10,
    });
    expect(await setRecoveryDay(db, owner, "2026-03-09", asOf, true)).toBe(
      true,
    );
    expect(await readRewards(db, owner, asOf)).toMatchObject({
      xp: 20,
      current: 2,
      longest: 2,
    });
    await recordRoutine(
      db,
      owner,
      { ...entry, day: "2026-03-08", amount: 3 },
      now,
    );
    expect(await readRewards(db, owner, asOf)).toMatchObject({
      xp: 10,
      current: 1,
      longest: 1,
    });
    expect(await readRewards(db, other, asOf)).toMatchObject({
      xp: 0,
      current: 0,
      longest: 0,
      personalRewards: [],
    });
    expect(await setRecoveryDay(db, owner, "2026-03-11", asOf, true)).toBe(
      false,
    );
    await setTaskCompletion(db, owner, task.id, true);
    await db.task.delete({ where: { id: task.id } });
    expect(await readRewards(db, owner, asOf)).toMatchObject({ xp: 10 });
    await db.routine.delete({ where: { id: routine.id } });
    expect(await readRewards(db, owner, asOf)).toMatchObject({
      xp: 0,
      dailyCompletions: 0,
      weeklyCompletions: 0,
      personalRewards: [{ id: treat.id, claimedAt: claimed.claimedAt }],
    });
  } finally {
    await db.user.deleteMany({ where: { id: { in: [owner, other] } } });
  }
  expect(await db.rewardEntry.count({ where: { userId: owner } })).toBe(0);
});
