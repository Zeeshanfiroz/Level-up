import "dotenv/config";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Check the index's file list and compiled browser assets, never print matches.
const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
const browserRoot = ".next/static";
const browser = existsSync(browserRoot)
  ? readdirSync(browserRoot, { recursive: true })
      .map((path) => join(browserRoot, path))
      .filter((file) => statSync(file).isFile())
  : [];
const forbidden =
  /(^|\/)(?:\.env(?:\..*)?|[^/]+\.(?:key|pem|p12|pfx|dump|sqlite|sqlitedb))$/i;
const signatures = [
  /-----BEGIN (?:RSA |OPENSSH |EC |ENCRYPTED )?PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{50,}\b/,
  /\bGOCSPX-[A-Za-z0-9_-]{20,}/,
];
const secrets = [
  "GOOGLE_CLIENT_SECRET",
  "LEVELUP_AI_KEY",
  "BETTER_AUTH_SECRET",
  "POSTGRES_PASSWORD",
  "DATABASE_URL",
]
  .map((key) => process.env[key])
  .filter(
    (value) =>
      value &&
      value.length >= 16 &&
      value !==
        "postgresql://levelup:ephemeral-ci-password@127.0.0.1:5432/levelup_test",
  );
const failures = new Set();
for (const file of [...tracked, ...browser]) {
  if (forbidden.test(file) && file !== ".env.example") failures.add(file);
  if (!existsSync(file)) continue;
  const content = readFileSync(file, "utf8");
  if (
    signatures.some((rx) => rx.test(content)) ||
    secrets.some((value) => content.includes(value))
  )
    failures.add(file);
}
if (failures.size) {
  console.error(
    "Potential credential exposure. Review these paths privately before continuing.",
    [...failures],
  );
  process.exitCode = 1;
} else
  console.log(
    "Checked " +
      tracked.length +
      " tracked files and " +
      browser.length +
      " browser assets for selected credential patterns.",
  );
