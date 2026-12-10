export type GuestTask = Readonly<{
  id: string;
  title: string;
  completed: boolean;
}>;

export const MAX_GUEST_TASKS = 200;
export const GUEST_TASKS_KEY = "levelup:guest:tasks:v1";
export const MAX_TASK_TITLE = 120;

function isTask(value: unknown): value is GuestTask {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    "title" in value &&
    typeof value.title === "string" &&
    value.title.trim().length > 0 &&
    value.title.length <= MAX_TASK_TITLE &&
    "completed" in value &&
    typeof value.completed === "boolean"
  );
}

export function parseTasks(raw: string): GuestTask[] {
  const data: unknown = JSON.parse(raw);
  if (
    !Array.isArray(data) ||
    data.length > MAX_GUEST_TASKS ||
    !data.every(isTask) ||
    new Set(data.map((task) => task.id)).size !== data.length
  ) {
    throw new Error("Guest task data is invalid.");
  }
  return data.map(({ id, title, completed }) => ({ id, title, completed }));
}

export function addTask(
  tasks: readonly GuestTask[],
  id: string,
  title: string,
): GuestTask[] {
  const normalized = title.trim();
  if (!normalized || normalized.length > MAX_TASK_TITLE) {
    throw new Error(
      `Enter a title between 1 and ${MAX_TASK_TITLE} characters.`,
    );
  }
  if (tasks.length >= MAX_GUEST_TASKS) {
    throw new Error("Guest task limit reached.");
  }
  if (!id || tasks.some((task) => task.id === id)) {
    throw new Error("Task identifier already exists or is invalid.");
  }
  return [...tasks, { id, title: normalized, completed: false }];
}

export function setCompleted(
  tasks: readonly GuestTask[],
  id: string,
  completed: boolean,
): GuestTask[] {
  return tasks.map((task) => (task.id === id ? { ...task, completed } : task));
}

export function removeTask(tasks: readonly GuestTask[], id: string) {
  return tasks.filter((task) => task.id !== id);
}

export function summarizeTasks(tasks: readonly GuestTask[]) {
  const completed = tasks.filter((task) => task.completed).length;
  return {
    total: tasks.length,
    completed,
    remaining: tasks.length - completed,
    percent: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
  };
}
