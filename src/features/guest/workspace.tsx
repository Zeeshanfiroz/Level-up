"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/identity";
import {
  addTask,
  GUEST_TASKS_KEY as KEY,
  MAX_TASK_TITLE,
  parseTasks,
  removeTask,
  setCompleted,
  summarizeTasks,
  type GuestTask,
} from "./tasks";

const CHANGE = "levelup:guest:tasks-changed";
const EMPTY = "[]";
const panelClass = "rounded-2xl border border-line bg-surface p-5 sm:p-7";

function readSnapshot() {
  try {
    return window.localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return null;
  }
}

function subscribe(callback: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === KEY || event.key === null) callback();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE, callback);
  };
}

function writeTasks(update: (tasks: GuestTask[]) => GuestTask[]) {
  const raw = readSnapshot();
  if (raw === null) {
    throw new Error("Browser storage is unavailable. No changes were saved.");
  }
  window.localStorage.setItem(KEY, JSON.stringify(update(parseTasks(raw))));
  window.dispatchEvent(new Event(CHANGE));
}

export function GuestWorkspace() {
  // The HTML form must not submit a navigation before React can save the task.
  const raw = useSyncExternalStore<string | null | undefined>(
    subscribe,
    readSnapshot,
    () => undefined,
  );
  const loading = raw === undefined;
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  let tasks: GuestTask[] = [];
  let storageError = "";
  try {
    if (raw === null) throw new Error("Browser storage is unavailable.");
    tasks = parseTasks(raw ?? EMPTY);
  } catch {
    storageError =
      "Guest data could not be loaded. Existing data has not been overwritten.";
  }
  const stats = summarizeTasks(tasks);
  const remainingLabel = `${stats.remaining} remaining`;

  function change(update: (tasks: GuestTask[]) => GuestTask[]) {
    try {
      writeTasks(update);
      setError("");
      return true;
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to save your changes.",
      );
      return false;
    }
  }

  function createTask(name: string) {
    return change((current) => addTask(current, crypto.randomUUID(), name));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createTask(title)) setTitle("");
  }

  return (
    <div className="mt-8 space-y-5 sm:mt-10">
      <section>
        <p className="eyebrow flex items-center gap-2">
          <Icon name="today" size={18} /> Guest workspace
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">
          Daily missions
        </h1>
        <p className="mt-2 text-muted">
          Your tasks are saved in this browser only.
        </p>
      </section>
      {storageError ? (
        <p role="alert" className="rounded-lg border border-line p-4">
          {storageError}
        </p>
      ) : (
        <>
          {tasks.length > 0 && (
            <section aria-label="Task progress" className="space-y-1">
              <div className="flex items-center justify-between gap-3 text-sm font-medium">
                <span className="tabular-nums">
                  {stats.completed} of {stats.total} done
                </span>
                <span className="text-muted">{remainingLabel}</span>
                <span className="font-semibold text-primary">
                  {stats.percent}%
                </span>
              </div>
              <progress
                aria-label="Task completion"
                value={stats.percent}
                max={100}
                className="block h-2 w-full accent-primary"
              />
            </section>
          )}
          <section className={panelClass}>
            <form onSubmit={submit} className="space-y-3">
              <label
                htmlFor="task-title"
                className="block text-lg font-semibold"
              >
                New mission
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="task-title"
                  disabled={loading}
                  required
                  maxLength={MAX_TASK_TITLE}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={
                    loading ? "Loading tasks…" : "What do you want to do today?"
                  }
                  className="min-h-12 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-2"
                />
                <Button type="submit" className="h-12 px-6" disabled={loading}>
                  Add task
                </Button>
              </div>
            </form>
            {error && (
              <p role="alert" className="mt-3 text-sm">
                {error}
              </p>
            )}
            {tasks.length === 0 ? (
              <div className="mt-6 space-y-3 border-t border-line pt-5">
                <p className="text-sm font-medium text-muted">
                  Or tap a suggestion to add it
                </p>
                <div className="flex flex-wrap gap-2">
                  {["Read 5 pages", "Walk for 10 minutes", "Plan tomorrow"].map(
                    (name) => (
                      <button
                        type="button"
                        key={name}
                        disabled={loading}
                        onClick={() => createTask(name)}
                        className="flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-accent-foreground hover:underline"
                      >
                        <span aria-hidden="true">+</span> {name}
                      </button>
                    ),
                  )}
                </div>
              </div>
            ) : (
              <ul className="mt-5 divide-y divide-line">
                {tasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <label className="flex min-w-0 flex-1 items-center gap-3">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          change((current) =>
                            setCompleted(current, task.id, checked),
                          );
                        }}
                        className="size-5 shrink-0 accent-primary"
                      />
                      <span
                        className={`min-w-0 wrap-anywhere ${task.completed ? "text-muted line-through" : ""}`}
                      >
                        {task.title}
                      </span>
                    </label>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Delete ${task.title}`}
                      onClick={() => {
                        if (window.confirm(`Delete “${task.title}”?`)) {
                          change((current) => removeTask(current, task.id));
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      <p className="text-xs leading-relaxed text-muted">
        Clearing browser data removes guest tasks. Avoid sensitive details on
        shared devices.
      </p>
    </div>
  );
}
