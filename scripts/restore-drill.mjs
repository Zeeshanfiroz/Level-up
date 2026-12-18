import "dotenv/config";
import { execFileSync } from "node:child_process";
import { performance } from "node:perf_hooks";

const start = performance.now();
const url = new URL(process.env.DATABASE_URL);
const role = process.env.POSTGRES_USER;
const socket =
  process.env.DOCKER_HOST ||
  execFileSync(
    "docker",
    ["context", "inspect", "--format", "{{.Endpoints.docker.Host}}"],
    { encoding: "utf8" },
  ).trim();
if (
  !/^(npipe:\/\/\/\/\.\/pipe\/|unix:\/\/\/)/.test(socket) ||
  !["localhost", "127.0.0.1"].includes(url.hostname) ||
  url.port !== "5432" ||
  !role ||
  url.username !== role ||
  url.search ||
  url.hash
)
  throw Error(
    "Use local Docker and the matching plain Compose loopback URL on port 5432.",
  );
const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const source = "levelup_drill_" + stamp;
const destination =
  "levelup_drill_" +
  new Date(Date.now() + 1000).toISOString().replace(/\D/g, "").slice(0, 14);
const backup = "/tmp/" + source + ".dump";
const docker = (...args) =>
  execFileSync("docker", ["compose", "exec", "-T", "db", ...args], {
    encoding: "utf8",
  });
function prisma(name, action) {
  const target = new URL(url.href);
  target.pathname = "/" + name;
  execFileSync(
    process.execPath,
    ["node_modules/prisma/build/index.js", "migrate", action],
    { env: { ...process.env, DATABASE_URL: target.href }, stdio: "inherit" },
  );
}
function seed(name, ...args) {
  execFileSync(process.execPath, ["scripts/seed-local.mjs", name, ...args], {
    stdio: "inherit",
  });
}
// Never reuse or drop databases. A name collision stops the drill.
console.log("Synthetic source", source, "restore target", destination);
docker("createdb", "-U", role, source);
prisma(source, "deploy");
seed(source);
seed(source);
docker(
  "pg_dump",
  "-Fc",
  "--no-owner",
  "--no-privileges",
  "-U",
  role,
  "-f",
  backup,
  source,
);
docker("createdb", "-U", role, destination);
docker(
  "pg_restore",
  "--no-owner",
  "--no-privileges",
  "-U",
  role,
  "--exit-on-error",
  "--single-transaction",
  "-d",
  destination,
  backup,
);
prisma(destination, "status");
seed(destination, "--check");
const counts = (name) =>
  docker(
    "psql",
    "-XAt",
    "-v",
    "ON_ERROR_STOP=1",
    "-U",
    role,
    "-d",
    name,
    "-c",
    `SELECT (SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL),(SELECT count(*) FROM goal_version),(SELECT count(*) FROM task),(SELECT sum(points) FROM reward_entry),(SELECT sum("elapsedMs") FROM focus_session),(SELECT count(*) FROM session),(SELECT count(*) FROM account)`,
  ).trim();
const result = counts(destination);
if (result !== counts(source) || !/^\d+\|1\|1\|10\|600000\|0\|0$/.test(result))
  throw Error("Unexpected restored totals");
console.log(
  "Matched migrations, versions, tasks, XP, focus ms, sessions and accounts",
  result,
  "in",
  Math.round(performance.now() - start),
  "ms",
);
