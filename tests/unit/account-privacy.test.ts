import { it, expect } from "vitest";
import {
  sessionMarker,
  isRecent,
  privacyCommand,
  allowPrivacyRequest,
} from "@/server/account-privacy";

it("requires the current session marker and exact explicit deletion confirmation", () => {
  const marker = sessionMarker("first");
  expect(marker).not.toBe(sessionMarker("second"));
  expect(privacyCommand.safeParse({ marker, action: "export" }).success).toBe(
    true,
  );
  const command = { marker, action: "delete", confirmation: "DELETE" };
  expect(privacyCommand.safeParse(command).success).toBe(true);
  expect(
    privacyCommand.safeParse({ ...command, userId: "untrusted" }).success,
  ).toBe(false);
  expect(
    privacyCommand.safeParse({ ...command, confirmation: "delete" }).success,
  ).toBe(false);
  expect(isRecent(new Date(0), new Date(299999))).toBe(true);
  expect(isRecent(new Date(0), new Date(300000))).toBe(false);
  expect(isRecent(new Date(1), new Date(0))).toBe(false);
});

it("bounds expensive privacy requests separately for each session", () => {
  const key = sessionMarker("rate");
  for (let i = 0; i < 5; i++) expect(allowPrivacyRequest(key, i)).toBe(true);
  expect(allowPrivacyRequest(key, 59999)).toBe(false);
  expect(allowPrivacyRequest(sessionMarker("separate"), 59999)).toBe(true);
  expect(allowPrivacyRequest(key, 60000)).toBe(true);
});
