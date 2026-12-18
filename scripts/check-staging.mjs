import { existsSync } from "node:fs";
import { serverEnvSchema } from "../src/server/env-schema.ts";

// Staging receives runtime configuration from its host. Avoid local dotenv fallbacks.
const parsed = serverEnvSchema.safeParse(process.env);
if (
  !parsed.success ||
  !parsed.data.GOOGLE_CLIENT_ID ||
  !parsed.data.GOOGLE_CLIENT_SECRET
) {
  console.error(
    "Supply the staging database, auth secret, HTTPS origin and Google web client in the runtime environment.",
  );
  process.exitCode = 1;
} else {
  const origin = new URL(parsed.data.BETTER_AUTH_URL);
  const database = new URL(parsed.data.DATABASE_URL);
  if (
    origin.protocol !== "https:" ||
    ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) ||
    ["/", "/levelup_test", "/levelup"].includes(database.pathname)
  ) {
    console.error(
      "Use a separate HTTPS staging origin and dedicated staging database.",
    );
    process.exitCode = 1;
  } else if (!existsSync(".next/BUILD_ID")) {
    console.error("Build the staging artifact before starting the server.");
    process.exitCode = 1;
  } else
    console.log(
      "Staging configuration and build are present. Provider access, TLS, database readiness and operational approval require separate checks.",
    );
}
