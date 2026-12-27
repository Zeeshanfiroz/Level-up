import "server-only";
import { parseServerEnv } from "./env-schema";

export function getServerEnv() {
  const parsed = parseServerEnv(process.env);
  if (!parsed.success) {
    throw new Error(
      `Invalid server environment fields: ${parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")}`,
    );
  }
  return parsed.data;
}
