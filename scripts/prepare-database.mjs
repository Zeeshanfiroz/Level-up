import { spawnSync } from "node:child_process";
import { Client } from "pg";

// Existing databases are read-only here, even with the initialization flag set.
export async function prepareDatabase(
  connectionString,
  initialize,
  prismaUrl = connectionString,
) {
  const db = new Client({ connectionString, connectionTimeoutMillis: 10000 });
  let empty;
  try {
    await db.connect();
    const result = await db.query(
      "SELECT NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public') AS empty",
    );
    empty = result.rows[0].empty === true;
  } finally {
    await db.end();
  }
  const command = empty && initialize ? "db:deploy" : "db:status";
  const result = spawnSync("npm", ["run", command], {
    stdio: "ignore",
    env: { ...process.env, DATABASE_URL: prismaUrl },
  });
  if (result.status !== 0) throw new Error("Migration check failed");
  return command;
}
