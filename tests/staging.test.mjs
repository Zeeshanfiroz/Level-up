import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { strict as assert } from "node:assert";
import { randomBytes } from "node:crypto";
import { renderDatabase } from "../scripts/prepare-render.mjs";
import { neonDeployment } from "../scripts/build-netlify.mjs";
import { parseServerEnv } from "../src/server/env-schema.ts";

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

const site = {
  SITE_NAME: "test-site",
  SITE_ID: "synthetic",
  URL: "https://test-site.netlify.app",
  CONTEXT: "production",
  BRANCH: "main",
  BETTER_AUTH_SECRET: staging.BETTER_AUTH_SECRET,
  DATABASE_URL:
    "postgresql://test:test@ep-example-pooler.c-10.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
};

test("Netlify uses the canonical URL and a TLS pool, with a direct migration connection", () => {
  const parsed = parseServerEnv({
    ...site,
    BETTER_AUTH_URL: "http://localhost",
  });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.BETTER_AUTH_URL, site.URL);
  const pool = new URL(parsed.data.DATABASE_URL);
  assert.equal(pool.searchParams.get("sslmode"), "verify-full");
  assert.ok(pool.hostname.includes("-pooler."));
  const plan = neonDeployment(site);
  assert.equal(plan.initialize, false);
  assert.equal(
    new URL(plan.direct).hostname,
    pool.hostname.replace("-pooler.", "."),
  );
  assert.equal(new URL(plan.prisma).searchParams.get("sslaccept"), "strict");
  assert.equal(
    neonDeployment({
      ...site,
      BRANCH: undefined,
      LEVELUP_INITIALIZE_NEON: "true",
    }).initialize,
    true,
  );
});

test("Netlify accepts the default upload label only without a linked repository", () => {
  const upload = { ...site, BRANCH: "master", LEVELUP_INITIALIZE_NEON: "true" };
  assert.equal(neonDeployment(upload).initialize, true);
  assert.throws(() =>
    neonDeployment({ ...upload, REPOSITORY_URL: "https://example.org/app" }),
  );
  assert.throws(() => neonDeployment({ ...upload, CONTEXT: "deploy-preview" }));
});

test("Netlify blocks previews, unexpected branches, spoofed databases and insecure connections", () => {
  for (const override of [
    { CONTEXT: "deploy-preview" },
    { BRANCH: "feature" },
    { SITE_ID: "" },
    { URL: "http://test-site.netlify.app" },
    { GOOGLE_CLIENT_ID: staging.GOOGLE_CLIENT_ID },
    { DATABASE_URL: site.DATABASE_URL.replace("-pooler", "") },
    {
      DATABASE_URL: site.DATABASE_URL.replace(
        "neon.tech",
        "neon.tech.example.org",
      ),
    },
    {
      DATABASE_URL: site.DATABASE_URL.replace(
        "sslmode=require",
        "sslmode=disable",
      ),
    },
    { DATABASE_URL: site.DATABASE_URL + "&host=localhost" },
  ]) {
    assert.throws(() =>
      neonDeployment({ ...site, LEVELUP_INITIALIZE_NEON: "true", ...override }),
    );
  }
});
