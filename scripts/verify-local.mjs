import "dotenv/config";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";

const url = new URL(process.env.DATABASE_URL);
if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
  throw new Error(
    "Local verification expects a loopback PostgreSQL connection.",
  );
}
url.pathname = "/levelup_test";
const npm = process.env.npm_execpath;
if (!npm) throw new Error("Start this check with npm run verify:local.");

const task = process.argv[2] === "measure" ? "measure" : "verify:checks";
const result = spawnSync(process.execPath, [npm, "run", task], {
  stdio: "inherit",
  env: {
    ...process.env,
    DATABASE_URL: url.toString(),
    BETTER_AUTH_URL: "http://127.0.0.1:3000",
    BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
    GOOGLE_CLIENT_ID: "levelup-browser-test.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "synthetic-browser-test-client",
  },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
