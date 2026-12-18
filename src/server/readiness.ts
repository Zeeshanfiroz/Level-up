import "server-only";
import { getDatabase } from "./db";
import { reportFailure } from "./operations";

export async function databaseReady() {
  try {
    // Probe deployed schema access without fetching a workspace row.
    await getDatabase()
      .$queryRaw`SELECT g.revision, c.days, f."elapsedMs", p.version FROM goal g, challenge c, focus_session f, plan_version p WHERE false`;
    return { status: "ready" };
  } catch {
    return {
      status: "unavailable",
      incident: reportFailure("database_readiness"),
    };
  }
}
