import { prepareDatabase } from "./prepare-database.mjs";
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

if (import.meta.main) {
  try {
    const command = await prepareDatabase(renderDatabase(process.env), true);
    console.log(`Render preview passed ${command}.`);
  } catch {
    console.error(
      "Preview startup stopped. Check Render variables, database access and migration history.",
    );
    process.exitCode = 1;
  }
}
