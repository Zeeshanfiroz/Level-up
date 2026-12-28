"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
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

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (change((current) => addTask(current, crypto.randomUUID(), title))) {
      setTitle("");
    }
  }

  return (
    <div className="space-y-7">
      <section>
        <p className="text-sm font-semibold text-primary">YOUR WORKSPACE</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">
          Daily missions
        </h1>
        <p className="mt-3 text-muted">
          Create and complete tasks. Guest tasks stay in this browser; they are
          not synced to an account.
        </p>
      </section>
      {storageError ? (
        <p role="alert" className="rounded-lg border border-line p-4">
          {storageError}
        </p>
      ) : (
        <>
          <section aria-label="Task progress" className={panelClass}>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm text-muted">Completed missions</p>
                <p className="mt-2 text-3xl font-semibold tabular-nums">
                  {stats.completed} / {stats.total}
                </p>
              </div>
              <span className="text-sm font-semibold text-primary">
                {stats.percent}%
              </span>
            </div>
            <progress
              aria-label="Task completion"
              value={stats.percent}
              max={100}
              className="mt-4 h-2 w-full accent-primary"
            />
            <p className="mt-3 text-sm text-muted">{remainingLabel}</p>
          </section>
          <section className={panelClass}>
            <h2 className="text-xl font-semibold">Task list</h2>
            <form onSubmit={submit} className="mt-5 space-y-2">
              <label htmlFor="task-title" className="text-sm font-medium">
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
                    loading
                      ? "Loading tasks…"
                      : "e.g. Practice guitar for 20 minutes"
                  }
                  className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2"
                />
                <Button type="submit" disabled={loading}>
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
              <p className="mt-6 rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">
                No missions yet. Add one meaningful action to get started.
              </p>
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
        Guest mode is a limited preview. Clearing browser data removes your
        tasks. Avoid entering sensitive information on a shared device.
      </p>
    </div>
  );
}
