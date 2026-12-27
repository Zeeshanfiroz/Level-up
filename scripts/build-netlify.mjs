import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { isNetlify, parseServerEnv } from "../src/server/env-schema.ts";
import { prepareDatabase } from "./prepare-database.mjs";

export function neonDeployment(env) {
  // Netlify can label a direct upload "master" even without a Git repository.
  const upload =
    !env.REPOSITORY_URL && (!env.BRANCH || env.BRANCH === "master");
  if (
    !isNetlify(env) ||
    env.CONTEXT !== "production" ||
    (!upload && env.BRANCH !== "main")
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
  let stage = "production site configuration";
  try {
    const plan = neonDeployment(process.env);
    // Only the deployed Functions need third-party credentials.
    delete process.env.LEVELUP_AI_KEY;
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    stage = "Next.js compilation";
    const build = spawnSync("npm", ["run", "build"], { stdio: "inherit" });
    if (build.status !== 0) throw new Error("Next build failed");
    stage = "Next.js adapter verification";
    if (!existsSync(".next/standalone/server.js"))
      throw new Error("Missing Netlify Next.js server output");
    stage = "Neon connectivity and migration checks";
    const command = await prepareDatabase(
      plan.direct,
      plan.initialize,
      plan.prisma,
    );
    console.log(`Neon passed ${command}.`);
  } catch {
    console.error(`Netlify build stopped during ${stage}.`);
    process.exitCode = 1;
  }
}
