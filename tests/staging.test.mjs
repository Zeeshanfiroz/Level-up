import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { strict as assert } from "node:assert";
import { randomBytes } from "node:crypto";
import { renderDatabase } from "../scripts/prepare-render.mjs";

const staging = {
  DATABASE_URL: "postgresql://db.example.invalid/levelup_staging",
  BETTER_AUTH_URL: "https://staging.example.invalid",
  BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
  GOOGLE_CLIENT_ID: "synthetic-staging.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: randomBytes(20).toString("hex"),
};
function check(overrides) {
  const result = spawnSync(process.execPath, ["scripts/check-staging.mjs"], {
    encoding: "utf8",
    env: { ...process.env, ...staging, ...overrides },
  });
  assert.equal(result.error, undefined);
  const log = result.stdout + result.stderr;
  for (const credential of [
    staging.DATABASE_URL,
    staging.GOOGLE_CLIENT_SECRET,
    staging.BETTER_AUTH_SECRET,
  ])
    assert.equal(log.includes(credential), false);
  return result.status;
}
test("accepts a built artifact with a separate synthetic HTTPS configuration", () => {
  assert.equal(check({}), 0);
});
test("rejects a missing provider, an insecure origin and a test database", () => {
  for (const env of [
    { GOOGLE_CLIENT_SECRET: "" },
    { BETTER_AUTH_URL: "http://staging.example.invalid" },
    { DATABASE_URL: "postgresql://localhost/levelup_test" },
  ])
    assert.equal(check(env), 1);
});

test("Render permits guest mode on the dedicated preview with free-only AI", () => {
  const preview = {
    RENDER: "true",
    RENDER_EXTERNAL_URL: "https://preview.onrender.com",
    BETTER_AUTH_URL: "https://preview.onrender.com",
    BETTER_AUTH_SECRET: staging.BETTER_AUTH_SECRET,
    DATABASE_URL: "postgresql://internal/levelup_render_ab12",
    LEVELUP_AI_ENABLED: "true",
    LEVELUP_AI_ENDPOINT: "https://openrouter.ai/api/v1/chat/completions",
    LEVELUP_AI_MODEL: "openrouter/free",
  };
  assert.equal(renderDatabase(preview), preview.DATABASE_URL);
  for (const override of [
    { RENDER: undefined },
    { BETTER_AUTH_URL: "https://other.onrender.com" },
    { GOOGLE_CLIENT_ID: staging.GOOGLE_CLIENT_ID },
    { DATABASE_URL: "postgresql://internal/levelup" },
    { DATABASE_URL: "postgresql://internal/levelup_render?schema=other" },
    { LEVELUP_AI_ENDPOINT: undefined },
    { LEVELUP_AI_MODEL: "openrouter/auto" },
  ]) {
    assert.throws(() => renderDatabase({ ...preview, ...override }));
  }
});
