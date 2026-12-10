import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";

const databasePassword = randomBytes(24).toString("hex");
const authSecret = randomBytes(32).toString("hex");
const content = [
  "POSTGRES_USER=levelup",
  `POSTGRES_PASSWORD=${databasePassword}`,
  "POSTGRES_DB=levelup",
  `DATABASE_URL=postgresql://levelup:${databasePassword}@127.0.0.1:5432/levelup`,
  `BETTER_AUTH_SECRET=${authSecret}`,
  "BETTER_AUTH_URL=http://127.0.0.1:3000",
  "",
].join("\n");

try {
  await writeFile(new URL("../.env", import.meta.url), content, {
    flag: "wx",
    mode: 0o600,
  });
  console.log("Created .env with random local credentials.");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log("Using existing .env.");
}
