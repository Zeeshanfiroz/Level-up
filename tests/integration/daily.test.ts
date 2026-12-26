import { expect, it, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { getDatabase } from "@/server/db";
import { exportWorkspace } from "@/server/account-export";
import { saveDaily } from "@/server/daily";

const db = getDatabase();
afterAll(() => db.$disconnect());
it("rejects stale notes and task changes, scopes exports and deletes by owner", async () => {
  const userId = randomUUID(),
    other = randomUUID(),
    day = "2026-12-20";
  await db.user.createMany({
    data: [userId, other].map((id) => ({
      id,
      email: id + "@example.invalid",
      name: "Daily test",
    })),
  });
  try {
    const draft = { action: "note", body: "First thought", day, revision: 0 };
    expect(await saveDaily(db, userId, draft, day)).toBe(true);
    expect(await saveDaily(db, userId, draft, day)).toBe(false);
    expect(
      await saveDaily(db, userId, { ...draft, day: "2026-12-21" }, day),
    ).toBe(false);
    const edits = await Promise.all(
      ["A", "B"].map((body) =>
        saveDaily(
          db,
          userId,
          { ...draft, revision: 1, body: "Edited thought " + body },
          day,
        ),
      ),
    );
    expect(edits.filter(Boolean)).toHaveLength(1);
    expect(
      await saveDaily(
        db,
        other,
        { ...draft, body: "Different workspace" },
        day,
      ),
    ).toBe(true);
    const task = await db.task.create({
      data: { title: "Before", userId, updatedAt: new Date("2020-01-01") },
    });
    const done = {
      action: "complete",
      id: task.id,
      updatedAt: task.updatedAt.toISOString(),
    };
    expect(await saveDaily(db, other, done, day)).toBe(false);
    const changed = await db.task.update({
      where: { id: task.id },
      data: { title: "After" },
    });
    expect(await saveDaily(db, userId, done, day)).toBe(false);
    expect(
      await saveDaily(
        db,
        userId,
        { ...done, updatedAt: changed.updatedAt.toISOString() },
        day,
      ),
    ).toBe(true);
    const exported = await new Response(exportWorkspace(db, userId)).text();
    expect(exported).toContain("Edited thought");
    expect(exported).not.toContain("Different workspace");
    await db.user.delete({ where: { id: userId } });
    expect(await db.dailyNote.count({ where: { userId } })).toBe(0);
    expect(await db.dailyNote.count({ where: { userId: other } })).toBe(1);
  } finally {
    await db.user.deleteMany({ where: { id: { in: [userId, other] } } });
  }
});
