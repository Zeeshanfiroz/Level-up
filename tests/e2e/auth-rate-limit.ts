import { setTimeout as delay } from "node:timers/promises";

type AuthResponse = {
  status(): number;
  headers(): Record<string, string>;
};

// Browser projects share the loopback server's real authentication quota.
// Only retry explicit throttling, never a rejected or failed account operation.
export async function respectAuthQuota<T extends AuthResponse>(
  attempt: () => Promise<T>,
  onThrottled?: () => Promise<void>,
): Promise<T> {
  for (let index = 0; index < 4; index++) {
    const response = await attempt();
    if (response.status() !== 429 || index === 3) return response;
    await onThrottled?.();
    const header = response.headers()["x-retry-after"];
    const seconds = Number(header);
    if (!header || !Number.isFinite(seconds) || seconds < 0 || seconds > 30) {
      throw new Error("Authentication throttle returned invalid retry advice");
    }
    await delay((seconds + 1) * 1000);
  }
  throw new Error("Authentication retry budget exhausted");
}
