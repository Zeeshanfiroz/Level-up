import { describe, expect, it } from "vitest";
import {
  addTask,
  MAX_GUEST_TASKS,
  parseTasks,
  removeTask,
  setCompleted,
  summarizeTasks,
} from "@/features/guest/tasks";

describe("Guest tasks", () => {
  it("normalizes titles and persists round-trip", () => {
    const tasks = addTask([], "a", "  Learn C++  ");
    expect(parseTasks(JSON.stringify(tasks))).toEqual([
      { id: "a", title: "Learn C++", completed: false },
    ]);
  });

  it("rejects invalid titles and duplicate identifiers", () => {
    expect(() => addTask([], "a", " ")).toThrow();
    expect(() => addTask([], "a", "x".repeat(121))).toThrow();
    expect(() => addTask([], "", "Task")).toThrow();
    expect(() => addTask(addTask([], "a", "Task"), "a", "Other")).toThrow();
  });

  it("rejects malformed and duplicate stored records", () => {
    expect(() => parseTasks("not JSON")).toThrow();
    expect(() => parseTasks('[{"id":"a","title":"Task"}]')).toThrow();
    const item = { id: "a", title: "Task", completed: false };
    expect(() => parseTasks(JSON.stringify([item, item]))).toThrow();
  });

  it("limits guest storage", () => {
    const tasks = Array.from({ length: MAX_GUEST_TASKS }, (_, index) => ({
      id: String(index),
      title: "Task",
      completed: false,
    }));
    expect(() => addTask(tasks, "extra", "Extra")).toThrow();
  });

  it("completes, reverses, and deletes only the selected task", () => {
    const original = addTask(addTask([], "a", "A"), "b", "B");
    const done = setCompleted(original, "a", true);
    expect(summarizeTasks(done)).toEqual({
      total: 2,
      completed: 1,
      remaining: 1,
      percent: 50,
    });
    expect(setCompleted(done, "a", true)).toEqual(done);
    expect(setCompleted(done, "a", false)).toEqual(original);
    expect(removeTask(done, "a")).toEqual([original[1]]);
    expect(summarizeTasks([]).percent).toBe(0);
  });
});
