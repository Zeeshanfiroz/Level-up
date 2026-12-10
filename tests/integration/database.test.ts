import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { getDatabase } from "@/server/db";

const db = getDatabase();
const rollback = new Error("Rollback test transaction");

afterAll(() => db.$disconnect());

describe("PostgreSQL persistence", () => {
  it("enforces unique email addresses and rolls back failed transactions", async () => {
    const id = randomUUID();
    const email = `${id}@example.invalid`;
    await expect(
      db.$transaction(async (tx) => {
        await tx.user.create({ data: { id, email, name: "Integration test" } });
        await tx.user.create({
          data: { id: randomUUID(), email, name: "Duplicate" },
        });
      }),
    ).rejects.toMatchObject({ code: "P2002" });
    expect(await db.user.findUnique({ where: { id } })).toBeNull();
  });

  it("cascades session deletion and leaves no test data", async () => {
    const id = randomUUID();
    await expect(
      db.$transaction(async (tx) => {
        await tx.user.create({
          data: {
            id,
            email: `${id}@example.invalid`,
            name: "Integration test",
          },
        });
        await tx.session.create({
          data: {
            id: randomUUID(),
            userId: id,
            token: randomUUID(),
            expiresAt: new Date(Date.now() + 60000),
          },
        });
        expect(await tx.session.count({ where: { userId: id } })).toBe(1);
        await tx.user.delete({ where: { id } });
        expect(await tx.session.count({ where: { userId: id } })).toBe(0);
        throw rollback;
      }),
    ).rejects.toBe(rollback);
    expect(await db.user.findUnique({ where: { id } })).toBeNull();
  });
});
