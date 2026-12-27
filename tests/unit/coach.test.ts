import { expect, it } from "vitest";
import { coachConfig } from "@/server/coach-provider";
import {
  localEdit,
  applyEdits,
  localOutline,
  edits,
  outline,
} from "@/features/coach/model";
import { suggest, validateDraft, type Context } from "@/features/roadmap/model";

const day = "2027-02-01";
it("keeps Netlify coaching local unless the free router and quota are safe", () => {
  const env = {
    NODE_ENV: "test",
    SITE_ID: "synthetic",
    SITE_NAME: "test-site",
    LEVELUP_AI_ENABLED: "true",
    LEVELUP_AI_KEY: "synthetic",
  } as const;
  const config = coachConfig(env);
  expect(config?.model).toBe("openrouter/free");
  expect(config?.url.href).toBe(
    "https://openrouter.ai/api/v1/chat/completions",
  );
  expect(config?.limit).toBe(5);
  for (const override of [
    { LEVELUP_AI_MODEL: "openrouter/auto" },
    { LEVELUP_AI_ENDPOINT: "https://example.org" },
    { LEVELUP_AI_DAILY_LIMIT: "6" },
    { LEVELUP_AI_KEY: "" },
    { LEVELUP_AI_ENABLED: "false" },
  ])
    expect(coachConfig({ ...env, ...override })).toBeNull();
});
const task = {
  key: "a",
  goalId: "goal",
  taskId: "a",
  title: "Study",
  minutes: 25,
  after: [],
  earliest: day,
  latest: day,
  daily: null,
  weekly: null,
};
const context: Context = {
  today: day,
  start: day,
  now: "08:00",
  capacity: 60,
  breakMinutes: 10,
  availability: [{ weekday: 1, from: "09:00", to: "11:00" }],
  busy: [],
  work: [task, { ...task, key: "b", taskId: "b", after: ["a"] }],
};
it("enforces breaks on generation and again after conversational edits", () => {
  const items = suggest(context, []);
  expect(items.map((i) => i.from)).toEqual(["09:00", "09:35"]);
  expect(validateDraft(context, items)).toBeNull();
  const changed = applyEdits(items, localEdit("Move step 2 to 09:26", items));
  expect(validateDraft(context, changed ?? [])).toContain("break");
  expect(items[1]?.from).toBe("09:35");
  expect(localEdit("Skip step 1", items).changes[0]?.omitted).toBe(true);
  expect(localEdit("Move all 30 minutes later", items).changes[0]?.from).toBe(
    "09:30",
  );
  expect(applyEdits(items, localEdit("delete everything", items))).toBeNull();
  expect(
    edits.safeParse({
      changes: [{ step: 1, day, from: "24:00", to: "28:00", omitted: false }],
    }).success,
  ).toBe(false);
});
it("uses a bounded fallback and requires explicit server configuration", () => {
  expect(coachConfig({ NODE_ENV: "test" })).toBeNull();
  expect(
    coachConfig({
      NODE_ENV: "test",
      LEVELUP_AI_ENABLED: "true",
      LEVELUP_AI_ENDPOINT: "http://example.invalid",
      LEVELUP_AI_KEY: "fake",
    }),
  ).toBeNull();
  const plan = localOutline({
    goal: "Study French",
    answer: "Irregular verbs",
    deadline: day,
    minutes: 20,
  });
  expect(outline.parse(plan).tasks[1]?.title).toContain("Irregular verbs");
  expect(
    outline.safeParse({ tasks: [{ title: "Run", minutes: 300 }] }).success,
  ).toBe(false);
});
