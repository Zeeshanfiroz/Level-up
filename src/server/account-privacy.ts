import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";

export const freshSeconds = 300;
const marker = z.string().regex(/^[a-f0-9]{64}$/);
export const privacyCommand = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("export"), marker }),
  z.strictObject({
    action: z.literal("delete"),
    marker,
    confirmation: z.literal("DELETE"),
  }),
]);
export function sessionMarker(sessionId: string) {
  return createHash("sha256")
    .update("levelup-privacy:" + sessionId)
    .digest("hex");
}
export function isRecent(createdAt: Date, now: Date) {
  const age = now.getTime() - createdAt.getTime();
  return age >= 0 && age < freshSeconds * 1000;
}

// Local protection against repeated expensive reads. Never store raw session IDs.
const attempts = new Map<string, { count: number; until: number }>();
export function allowPrivacyRequest(key: string, now: number) {
  const existing = attempts.get(key);
  if (existing && existing.until > now) {
    if (existing.count >= 5) return false;
    existing.count++;
    return true;
  }
  if (attempts.size >= 2048) {
    for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k);
    if (attempts.size >= 2048) return false;
  }
  attempts.set(key, { count: 1, until: now + 60000 });
  return true;
}
