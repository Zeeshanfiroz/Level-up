import { randomUUID } from "node:crypto";
import { test as base } from "@playwright/test";
import { betterAuth } from "better-auth";
import { testUtils } from "better-auth/plugins";
import { Pool } from "pg";
import { serverEnvSchema } from "../../src/server/env-schema";

export const test = base.extend<{ signInToTestAccount: () => Promise<void> }>({
  signInToTestAccount: async ({ context }, runTest) => {
    const env = serverEnvSchema.parse(process.env);
    const host = new URL(env.DATABASE_URL).hostname;
    if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) {
      throw new Error(
        "Browser account fixtures require a local PostgreSQL database.",
      );
    }
    const pool = new Pool({ connectionString: env.DATABASE_URL, max: 1 });
    const auth = betterAuth({
      database: pool,
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
      plugins: [testUtils()],
    });
    const users: string[] = [];
    try {
      const helpers = (await auth.$context).test;
      try {
        await runTest(async () => {
          const user = await helpers.saveUser(
            helpers.createUser({
              email: `e2e-${randomUUID()}@example.invalid`,
            }),
          );
          users.push(user.id);
          await context.addCookies(
            await helpers.getCookies({ userId: user.id }),
          );
        });
      } finally {
        for (const id of users) await helpers.deleteUser(id);
      }
    } finally {
      await pool.end();
    }
  },
});
