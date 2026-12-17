import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { getDatabase } from "./db";
import { getServerEnv } from "./env";
import { freshSeconds } from "./account-privacy";

function createAuth() {
  const env = getServerEnv();
  return betterAuth({
    database: prismaAdapter(getDatabase(), {
      provider: "postgresql",
      transaction: true,
    }),
    session: { freshAge: freshSeconds },
    user: { deleteUser: { enabled: true } },
    // Only the signed-in privacy route may invoke the server API after explicit confirmation.
    disabledPaths: ["/delete-user", "/delete-user/callback"],
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.BETTER_AUTH_URL],
    emailAndPassword: { enabled: false },
    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
              disableIdTokenSignIn: true,
            },
          }
        : {},
    account: { encryptOAuthTokens: true, accountLinking: { enabled: false } },
    rateLimit: { enabled: true },
    logger: { disabled: true },
    plugins: [nextCookies()],
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  auth ??= createAuth();
  return auth;
}
