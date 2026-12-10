"use client";

import { useOptimistic, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  GUEST_TASKS_KEY,
  MAX_TASK_TITLE,
  parseTasks,
} from "@/features/guest/tasks";
import { taskPriority, type TaskFields, type TaskListRow } from "./model";
import { changeTasks } from "./actions";

const field =
  "block w-full rounded-md border border-input bg-surface px-3 py-2";

function TaskForm({
  task,
  submit,
  pending,
}: {
  task?: TaskListRow;
  submit: (fields: TaskFields, form: HTMLFormElement) => void;
  pending: boolean;
}) {
  function handle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    submit(
      {
        title: value("title"),
        category: value("category") || null,
        priority: taskPriority.parse(value("priority")),
        tags: value("tags")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        dueDate: value("dueDate") || null,
        estimateMinutes: value("estimateMinutes")
          ? Number(value("estimateMinutes"))
          : null,
      },
      form,
    );
  }
  return (
    <form onSubmit={handle} className="space-y-3">
      <label className="block">
        Task title
        <input
          className={field}
          name="title"
          maxLength={MAX_TASK_TITLE}
          required
          defaultValue={task?.title}
        />
      </label>
      <details open={task ? true : undefined}>
        <summary className="cursor-pointer text-primary">
          Planning details
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label>
            Priority
            <select
              className={field}
              name="priority"
              defaultValue={task?.priority ?? "normal"}
            >
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>
            Due date
            <input
              className={field}
              name="dueDate"
              type="date"
              defaultValue={task?.dueDate ?? ""}
            />
          </label>
          <label>
            Estimate (minutes)
            <input
              className={field}
              name="estimateMinutes"
              type="number"
              min="1"
              max="1440"
              defaultValue={task?.estimateMinutes ?? ""}
            />
          </label>
          <label>
            Category
            <input
              className={field}
              name="category"
              maxLength={48}
              defaultValue={task?.category ?? ""}
            />
          </label>
          <label>
            Tags (comma separated)
            <input
              className={field}
              name="tags"
              maxLength={330}
              defaultValue={task?.tags.join(", ")}
            />
          </label>
        </div>
      </details>
      <Button type="submit" disabled={pending}>
        {task ? "Save changes" : "Add task"}
      </Button>
    </form>
  );
}

export function TaskList({
  items,
  today,
}: {
  items: TaskListRow[];
  today: string;
}) {
  const [pending, start] = useTransition();
  const [completion, showCompletion] = useOptimistic<{
    kind: "task" | "subtask";
    id: string;
    complete: boolean;
  } | null>(null);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  function run(
    command: Parameters<typeof changeTasks>[0],
    success?: () => void,
  ) {
    setMessage("");
    start(async () => {
      if (command.action === "complete")
        showCompletion({
          kind: "task",
          id: command.id,
          complete: command.complete,
        });
      if (command.action === "updateSubtask")
        showCompletion({
          kind: "subtask",
          id: command.subtaskId,
          complete: command.completed,
        });
      try {
        const result = await changeTasks(command);
        setMessage(result.message);
        if (result.ok) success?.();
      } catch {
        setMessage("Could not reach your workspace. Refresh and try again.");
      }
    });
  }
  function importTasks() {
    try {
      const tasks = parseTasks(localStorage.getItem(GUEST_TASKS_KEY) ?? "[]");
      if (!tasks.length) {
        setMessage("There are no guest tasks in this browser.");
        return;
      }
      run({ action: "import", tasks });
    } catch {
      setMessage(
        "Guest tasks could not be read. Your browser copy is preserved.",
      );
    }
  }
  return (
    <>
      <section
        className="space-y-4 rounded-xl border border-line bg-surface p-5"
        aria-label="New task"
      >
        <h2 className="text-xl font-semibold">New task</h2>
        <TaskForm
          pending={pending}
          submit={(fields, form) =>
            run({ action: "create", fields }, () => form.reset())
          }
        />
      </section>
      <p role="status">{message}</p>
      {items.length ? (
        <ul className="divide-y divide-line">
          {items.map((task) => (
            <li key={task.id} className="space-y-3 py-4">
              {editing === task.id ? (
                <>
                  <TaskForm
                    task={task}
                    pending={pending}
                    submit={(fields) =>
                      run({ action: "edit", id: task.id, fields }, () =>
                        setEditing(null),
                      )
                    }
                  />
                  <Button
                    variant="outline"
                    disabled={pending}
                    onClick={() => setEditing(null)}
                  >
                    Cancel edit
                  </Button>
                </>
              ) : (
                <>
                  <label className="flex items-center gap-3 font-semibold">
                    <input
                      className="size-5 shrink-0 accent-primary"
                      type="checkbox"
                      checked={
                        completion?.kind === "task" && completion.id === task.id
                          ? completion.complete
                          : Boolean(task.completedAt)
                      }
                      disabled={pending}
                      onChange={(e) =>
                        run({
                          action: "complete",
                          id: task.id,
                          complete: e.target.checked,
                        })
                      }
                    />
                    <span
                      className={
                        task.completedAt
                          ? "wrap-anywhere line-through"
                          : "wrap-anywhere"
                      }
                    >
                      {task.title}
                    </span>
                  </label>
                  <p className="text-sm wrap-anywhere text-muted">
                    {[
                      task.priority + " priority",
                      task.category,
                      ...task.tags.map((tag) => "#" + tag),
                      task.dueDate && "Due " + task.dueDate,
                      task.estimateMinutes && task.estimateMinutes + " min",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <div className="flex gap-3">
                    {!task.completedAt &&
                      task.dueDate &&
                      task.dueDate < today && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={pending}
                          onClick={() => {
                            if (task.dueDate)
                              run({
                                action: "carry",
                                id: task.id,
                                previous: task.dueDate,
                              });
                          }}
                        >
                          Move to today
                        </Button>
                      )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pending}
                      aria-label={`Edit ${task.title}`}
                      onClick={() => setEditing(task.id)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pending}
                      aria-label={`Delete ${task.title}`}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete “${task.title}” from your workspace?`,
                          )
                        )
                          run({ action: "delete", id: task.id });
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                  <details>
                    <summary className="cursor-pointer text-primary">
                      Checklist (
                      {task.subtasks.filter((item) => item.completed).length}/
                      {task.subtasks.length})
                    </summary>
                    <ul className="space-y-2 py-2">
                      {task.subtasks.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3"
                        >
                          <label className="flex min-w-0 items-center gap-2">
                            <input
                              type="checkbox"
                              checked={
                                completion?.kind === "subtask" &&
                                completion.id === item.id
                                  ? completion.complete
                                  : item.completed
                              }
                              disabled={pending}
                              onChange={(event) =>
                                run({
                                  action: "updateSubtask",
                                  id: task.id,
                                  subtaskId: item.id,
                                  completed: event.target.checked,
                                })
                              }
                            />
                            <span className="wrap-anywhere">{item.title}</span>
                          </label>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={pending}
                            aria-label={`Remove ${item.title}`}
                            onClick={() => {
                              if (window.confirm("Remove this subtask?"))
                                run({
                                  action: "removeSubtask",
                                  id: task.id,
                                  subtaskId: item.id,
                                });
                            }}
                          >
                            Remove
                          </Button>
                        </li>
                      ))}
                    </ul>
                    <form
                      className="flex flex-wrap items-end gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const form = event.currentTarget;
                        run(
                          {
                            action: "addSubtask",
                            id: task.id,
                            subtaskId: crypto.randomUUID(),
                            title: String(
                              new FormData(form).get("title") ?? "",
                            ),
                          },
                          () => form.reset(),
                        );
                      }}
                    >
                      <label className="min-w-0 flex-1">
                        New subtask
                        <input
                          className={field}
                          name="title"
                          required
                          maxLength={120}
                        />
                      </label>
                      <Button
                        disabled={pending}
                        type="submit"
                        variant="outline"
                      >
                        Add subtask
                      </Button>
                    </form>
                  </details>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">No tasks match this view.</p>
      )}
      <details className="border-t border-line py-4">
        <summary className="cursor-pointer font-semibold">
          Import guest tasks
        </summary>
        <p className="my-3 text-sm text-muted">
          Copy guest tasks from this browser into your private workspace as open
          tasks. Your browser copy stays available.
        </p>
        <Button variant="outline" disabled={pending} onClick={importTasks}>
          Import from this browser
        </Button>
      </details>
    </>
  );
}
