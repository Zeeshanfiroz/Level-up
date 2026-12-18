import { randomUUID } from "node:crypto";
import { test as base } from "@playwright/test";
import { betterAuth } from "better-auth";
import { testUtils } from "better-auth/plugins";
import { PrismaPg } from "@prisma/adapter-pg";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "../../src/generated/prisma/client";
import { serverEnvSchema } from "../../src/server/env-schema";

export const test = base.extend<{
  signInToTestAccount: (options?: {
    expiredFreshness?: boolean;
    prepare?: (db: PrismaClient, userId: string) => Promise<void>;
  }) => Promise<void>;
}>({
  signInToTestAccount: async ({ context }, runTest) => {
    const env = serverEnvSchema.parse(process.env);
    const url = new URL(env.DATABASE_URL);
    if (
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      url.pathname !== "/levelup_test"
    ) {
      throw new Error(
        "Browser account fixtures require the local levelup_test database.",
      );
    }
    // Match application timestamp serialization in every host time zone.
    const db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 1 }),
    });
    const auth = betterAuth({
      database: prismaAdapter(db, {
        provider: "postgresql",
        transaction: true,
      }),
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
      plugins: [testUtils()],
    });
    const users: string[] = [];
    try {
      const helpers = (await auth.$context).test;
      try {
        await runTest(async (options) => {
          const user = await helpers.saveUser(
            helpers.createUser({
              email: `e2e-${randomUUID()}@example.invalid`,
            }),
          );
          users.push(user.id);
          await options?.prepare?.(db, user.id);
          const cookies = await helpers.getCookies({ userId: user.id });
          if (options?.expiredFreshness) {
            await db.session.updateMany({
              where: { userId: user.id },
              data: { createdAt: new Date(Date.now() - 360000) },
            });
          }
          await context.addCookies(cookies);
        });
      } finally {
        await db.user.deleteMany({
          where: { id: { in: users }, email: { endsWith: "@example.invalid" } },
        });
      }
    } finally {
      await db.$disconnect();
    }
  },
});
