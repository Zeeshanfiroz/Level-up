import { it, expect, vi } from "vitest";
import { databaseReady } from "@/server/readiness";
import { reportFailure } from "@/server/operations";

vi.mock("@/server/db", () => ({
  getDatabase: () => {
    throw Error("sensitive connection details");
  },
}));

it("reports a database outage with only a correlation ID and safe category", async () => {
  const output = vi.spyOn(console, "error").mockImplementation(() => undefined);
  try {
    const result = await databaseReady();
    expect(result.status).toBe("unavailable");
    const message = String(output.mock.calls[0]?.[0]);
    expect(JSON.parse(message)).toEqual({
      severity: "error",
      event: "database_readiness",
      time: expect.any(String),
      incident: result.incident,
    });
    expect(result.incident).toMatch(/^[a-f0-9-]{36}$/);
    expect(message).not.toContain("sensitive");
    expect(reportFailure("account_privacy")).not.toBe(result.incident);
  } finally {
    output.mockRestore();
  }
});
