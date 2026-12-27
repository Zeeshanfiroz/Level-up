import { spawnSync } from "node:child_process";
import { isNetlify, parseServerEnv } from "../src/server/env-schema.ts";
import { prepareDatabase } from "./prepare-database.mjs";

export function neonDeployment(env) {
  // A direct production upload has no linked Git repository or branch.
  if (
    !isNetlify(env) ||
    env.CONTEXT !== "production" ||
    ((env.BRANCH || env.REPOSITORY_URL) && env.BRANCH !== "main")
  )
    throw new Error("Only the production branch can initialize Neon");
  const parsed = parseServerEnv(env);
  if (!parsed.success) throw new Error("Check the Netlify site settings");

  // Prisma migrations need the direct endpoint, not PgBouncer.
  const direct = new URL(parsed.data.DATABASE_URL);
  direct.hostname = direct.hostname.replace("-pooler.", ".");
  const prisma = new URL(direct);
  prisma.search = "?sslmode=require&sslaccept=strict";
  return {
    direct: direct.href,
    prisma: prisma.href,
    initialize: env.LEVELUP_INITIALIZE_NEON === "true",
  };
}

if (import.meta.main) {
  try {
    const plan = neonDeployment(process.env);
    // Only the deployed Functions need third-party credentials.
    delete process.env.LEVELUP_AI_KEY;
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    const build = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
    if (build.status !== 0) throw new Error("Next build failed");
    const command = await prepareDatabase(
      plan.direct,
      plan.initialize,
      plan.prisma,
    );
    console.log(`Neon passed ${command}.`);
  } catch {
    console.error(
      "Netlify build stopped. Check the production branch, site variables, build output and Neon migration status.",
    );
    process.exitCode = 1;
  }
}
