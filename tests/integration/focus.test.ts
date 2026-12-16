import { randomUUID } from "node:crypto";
import { it, expect, afterAll } from "vitest";
import { getDatabase } from "@/server/db";
import { readFocus, startFocus, updateFocus } from "@/server/focus";
import { readRewards } from "@/server/rewards";

const db = getDatabase();
afterAll(() => db.$disconnect());
it("keeps one owner timer across tabs and pays only for completed work", async () => {
  const owner = randomUUID(),
    other = randomUUID();
  await db.user.createMany({
    data: [owner, other].map((id) => ({
      id,
      name: "Synthetic",
      email: id + "@example.invalid",
    })),
  });
  try {
    const task = await db.task.create({
      data: { title: "Study", userId: owner },
    });
    const start = {
      id: randomUUID(),
      mode: "custom" as const,
      minutes: 1,
      breakMinutes: 5,
      subject: "Physics",
      taskId: task.id,
    };
    const time = (seconds: number) => () =>
      new Date(Date.parse("2026-03-09T18:29:00Z") + seconds * 1000);
    expect(await startFocus(db, other, start, time(0))).toBe("unavailable");
    const result = await Promise.all([
      startFocus(db, owner, start, time(0)),
      startFocus(db, owner, start, time(0)),
    ]);
    expect(result.sort()).toEqual(["already-saved", "started"]);
    expect(
      await startFocus(db, owner, { ...start, id: randomUUID() }, time(1)),
    ).toBe("busy");
    expect((await readFocus(db, other)).active).toBeNull();
    const zone = "Asia/Kolkata";
    const ref = { id: start.id, revision: 1 };
    expect(
      await updateFocus(db, other, { ...ref, action: "pause" }, zone, time(5)),
    ).toBe("unavailable");
    expect(
      await updateFocus(
        db,
        owner,
        { ...ref, action: "finish" },
        zone,
        time(10),
      ),
    ).toBe("early");
    expect(
      await updateFocus(
        db,
        owner,
        { ...ref, action: "pause", note: "Doorbell" },
        zone,
        time(20),
      ),
    ).toBe("paused");
    expect(
      await updateFocus(
        db,
        owner,
        { ...ref, action: "cancel" },
        zone,
        time(22),
      ),
    ).toBe("changed");
    expect((await readFocus(db, owner)).active).toMatchObject({
      elapsedMs: 20000,
      runningSince: null,
      note: "Doorbell",
      task: { title: "Study" },
    });
    expect(
      await updateFocus(
        db,
        owner,
        { ...ref, revision: 2, action: "resume" },
        zone,
        time(80),
      ),
    ).toBe("running");
    const finish = () =>
      updateFocus(
        db,
        owner,
        { ...ref, revision: 3, action: "finish" },
        zone,
        time(150),
      );
    expect((await Promise.all([finish(), finish()])).sort()).toEqual([
      "already-saved",
      "completed",
    ]);
    const summary = await readFocus(db, owner);
    expect(summary.active).toBeNull();
    expect(summary.history).toMatchObject([
      { elapsedMs: 60000, note: "Doorbell", status: "completed" },
    ]);
    expect(summary.subjects).toMatchObject([
      { subject: "Physics", _sum: { elapsedMs: 60000 } },
    ]);
    expect(await readRewards(db, owner, "2026-03-10")).toMatchObject({
      xp: 10,
      dailyCompletions: 1,
    });
    await db.task.delete({ where: { id: task.id } });
    expect((await readFocus(db, owner)).history[0]?.task).toBeNull();
    const watch = {
      id: randomUUID(),
      subject: "Music",
      taskId: null,
      mode: "stopwatch" as const,
      breakMinutes: 0,
    };
    await startFocus(db, owner, watch, time(200));
    await updateFocus(
      db,
      owner,
      { id: watch.id, revision: 1, action: "cancel" },
      zone,
      time(600),
    );
    await updateFocus(
      db,
      owner,
      { id: watch.id, revision: 1, action: "finish" },
      zone,
      time(650),
    );
    expect((await readFocus(db, owner)).subjects).toHaveLength(1);
    expect(await db.rewardEntry.count({ where: { userId: owner } })).toBe(1);
    expect(
      await db.earnedAchievement.count({
        where: { userId: owner, key: "first_focus" },
      }),
    ).toBe(1);
  } finally {
    await db.user.deleteMany({ where: { id: { in: [owner, other] } } });
  }
  expect(await db.focusSession.count({ where: { userId: owner } })).toBe(0);
});
