import "dotenv/config";
import { randomUUID } from "node:crypto";
import { Client } from "pg";

// A reproducible synthetic account for restore drills. No login or provider is created.
const url = new URL(process.env.DATABASE_URL);
if (
  !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
  url.search ||
  url.hash
)
  throw Error("Use a plain local PostgreSQL URL.");
const drill = process.argv[2] ?? "levelup_test";
if (drill !== "levelup_test" && !/^levelup_drill_[0-9]{14}$/.test(drill))
  throw Error("Only a local test or rehearsal database is allowed.");
url.pathname = "/" + drill;
const client = new Client({
  connectionString: url.href,
  connectionTimeoutMillis: 5000,
});
const owner = "levelup-recovery-fixture-v1";
const email = "recovery-v1@example.invalid";
const goal = randomUUID(),
  task = randomUUID();
async function seed() {
  await client.connect();
  const checkOnly = process.argv[3] === "--check";
  await client.query(checkOnly ? "BEGIN READ ONLY" : "BEGIN");
  const created = checkOnly
    ? { rowCount: 0 }
    : await client.query(
        `INSERT INTO "user" (id,name,email,"updatedAt") VALUES ($1,'Recovery fixture',$2,now()) ON CONFLICT(id) DO NOTHING`,
        [owner, email],
      );
  if (created.rowCount === 1) {
    await client.query(
      `INSERT INTO goal (id,"userId",title,start,deadline) VALUES ($1,$2,'Learn piano',current_date-1,current_date+15)`,
      [goal, owner],
    );
    await client.query(
      `INSERT INTO challenge ("goalId",mode,days) VALUES ($1,'personal',17)`,
      [goal],
    );
    await client.query(
      `INSERT INTO schedule_version ("goalId",revision,slots) VALUES ($1,1,$2::jsonb)`,
      [
        goal,
        JSON.stringify([{ title: "Practice", from: "09:00", to: "09:30" }]),
      ],
    );
    await client.query(
      `INSERT INTO milestone(id,"goalId",title,due) VALUES ($1,$2,'Read a score',current_date+5)`,
      [randomUUID(), goal],
    );
    await client.query(
      `INSERT INTO task(id,"userId","goalId",title,"dueDate","updatedAt","completedAt") VALUES ($1,$2,$3,'Practice scales',current_date,now(),now())`,
      [task, owner, goal],
    );
    await client.query(
      `INSERT INTO focus_session (id,"userId","goalId","taskId",subject,mode,status,"breakMinutes","startedAt","elapsedMs","endedAt") VALUES ($1,$2,$3,$4,'Piano','stopwatch','completed',0,now()-interval '10 minutes',600000,now())`,
      [randomUUID(), owner, goal, task],
    );
  }
  const snapshot = await client.query(
    `SELECT 1 FROM "user" u JOIN goal g ON g."userId"=u.id JOIN challenge c ON c."goalId"=g.id
 JOIN goal_version v ON v."goalId"=g.id AND v.revision=1
 JOIN schedule_version s ON s."goalId"=g.id AND s.revision=1
 JOIN milestone m ON m."goalId"=g.id JOIN task t ON t."goalId"=g.id AND t."userId"=u.id
 JOIN focus_session f ON f."taskId"=t.id AND f."goalId"=g.id AND f."userId"=u.id
 JOIN reward_entry r ON r."userId"=u.id AND r.source='task/'||t.id
 WHERE u.id=$1 AND u.email=$2 AND c.days=17 AND f."elapsedMs"=600000 AND r.points=10`,
    [owner, email],
  );
  if (snapshot.rowCount !== 1) throw Error("Fixture conflict");
  await client.query("COMMIT");
  console.log(
    drill,
    created.rowCount ? "Seeded" : "Verified existing",
    "17-day goal, schedule, milestone, task, 600000ms of focus and 10 XP.",
  );
}
try {
  await seed();
} catch {
  await client.query("ROLLBACK").catch(() => undefined);
  console.error(
    "Fixture aborted. Check the isolated database, migrations and synthetic account.",
  );
  process.exitCode = 1;
} finally {
  await client.end();
}
