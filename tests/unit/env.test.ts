import { describe, expect, it } from "vitest";
import { serverEnvSchema } from "@/server/env-schema";

const valid = {
  DATABASE_URL: "postgresql://test:test@127.0.0.1:5432/test",
  BETTER_AUTH_URL: "http://127.0.0.1:3000",
  BETTER_AUTH_SECRET: "x".repeat(64),
};

describe("server environment validation", () => {
  it("accepts valid local configuration", () => {
    expect(serverEnvSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    { DATABASE_URL: "https://example.com" },
    { BETTER_AUTH_SECRET: "short" },
    { BETTER_AUTH_URL: "javascript:alert(1)" },
    { BETTER_AUTH_URL: "http://workspace.example" },
    { BETTER_AUTH_URL: "https://workspace.example/callback" },
    { BETTER_AUTH_URL: "https://example@workspace.example" },
    { GOOGLE_CLIENT_ID: "client" },
    { GOOGLE_CLIENT_SECRET: "secret" },
  ])("rejects invalid configuration %j", (invalid) => {
    expect(serverEnvSchema.safeParse({ ...valid, ...invalid }).success).toBe(
      false,
    );
  });

  it("rejects missing required configuration", () => {
    expect(serverEnvSchema.safeParse({}).success).toBe(false);
  });
});
