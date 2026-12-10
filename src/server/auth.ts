import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getDatabase } from "./db";
import { getServerEnv } from "./env";

function createAuth() {
  const env = getServerEnv();
  return betterAuth({
    database: prismaAdapter(getDatabase(), { provider: "postgresql" }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.BETTER_AUTH_URL],
    emailAndPassword: {
      enabled: env.LEVELUP_LOCAL_AUTH === "true",
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    rateLimit: { enabled: true },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  auth ??= createAuth();
  return auth;
}
