import { spawnSync } from "node:child_process";
import { Client } from "pg";
import { serverEnvSchema } from "../src/server/env-schema.ts";

export function renderDatabase(settings) {
  const env = serverEnvSchema.parse(settings);
  const database = new URL(env.DATABASE_URL);
  const origin = new URL(env.BETTER_AUTH_URL);
  if (
    settings.RENDER !== "true" ||
    origin.protocol !== "https:" ||
    !origin.hostname.endsWith(".onrender.com") ||
    env.BETTER_AUTH_URL !== settings.RENDER_EXTERNAL_URL ||
    !/^\/levelup_render(_[a-z0-9]+)?$/.test(database.pathname) ||
    database.search ||
    database.hash
  ) {
    throw new Error("Invalid preview configuration");
  }
  if (
    settings.LEVELUP_AI_ENABLED === "true" &&
    (settings.LEVELUP_AI_MODEL !== "openrouter/free" ||
      settings.LEVELUP_AI_ENDPOINT !==
        "https://openrouter.ai/api/v1/chat/completions")
  ) {
    throw new Error("Invalid free provider");
  }

  return env.DATABASE_URL;
}

// Free web services have no pre-deploy step. Initialize only a fresh preview.
async function prepare() {
  const db = new Client({
    connectionString: renderDatabase(process.env),
    connectionTimeoutMillis: 10000,
  });
  let command;
  try {
    await db.connect();
    const result = await db.query(
      "SELECT NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public') AS empty",
    );
    command = result.rows[0].empty === true ? "db:deploy" : "db:status";
  } finally {
    await db.end();
  }
  // On restart, refuse pending migrations until reviewed and applied separately.
  const result = spawnSync("npm", ["run", command], { stdio: "ignore" });
  if (result.status !== 0) throw new Error("Migration check failed");
  console.log(`Render preview passed ${command}.`);
}

if (import.meta.main) {
  try {
    await prepare();
  } catch {
    console.error(
      "Preview startup stopped. Check Render variables, database access and migration history.",
    );
    process.exitCode = 1;
  }
}
