"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeTasks } from "@/features/tasks/actions";
import { saveFocus } from "@/features/focus/actions";
import { syncDaily } from "@/features/daily/actions";
import { useOnline } from "@/features/daily/online";
import { Icon } from "@/components/ui/identity";

type Task = {
  updatedAt: string;
  id: string;
  title: string;
  due: string | null;
};
export function DailyTasks({
  marker,
  tasks,
  today,
}: {
  marker: string;
  tasks: Task[];
  today: string;
}) {
  const online = useOnline();
  const [queue, setQueue] = useState<Task[]>([]);
  function remove(task: Task) {
    setQueue((q) => q.filter((t) => t.id !== task.id));
  }
  function submit(task: Task) {
    start(async () => {
      try {
        const issue = await syncDaily(marker, {
          action: "complete",
          id: task.id,
          updatedAt: task.updatedAt,
        });
        if (!issue) {
          remove(task);
          setUndo(task);
        }
        setFeedback(issue ?? "Completion saved.");
      } catch {
        setFeedback("Unable to sync. Your pending task is still here.");
      }
    });
  }
  const router = useRouter();
  const [pending, start] = useTransition();
  const [undo, setUndo] = useState<Task>();
  const [feedback, setFeedback] = useState("");
  function act(task: Task, action: "focus" | "complete" | "undo") {
    setFeedback("");
    if (!navigator.onLine) {
      if (action === "complete")
        setQueue((q) => (q.some((t) => t.id === task.id) ? q : [...q, task]));
      return;
    }
    start(async () => {
      try {
        if (action === "focus") {
          const result = await saveFocus({
            mode: "pomodoro",
            subject: task.title.slice(0, 80),
            taskId: task.id,
            breakMinutes: 5,
            id: crypto.randomUUID(),
          });
          if (result.ok) router.push("/workspace/focus");
          else setFeedback(result.message);
        } else {
          const result = await changeTasks({
            action: "complete",
            id: task.id,
            complete: action === "complete",
          });
          if (result.ok) setUndo(action === "complete" ? task : undefined);
          setFeedback(result.message);
        }
      } catch {
        setFeedback("Connection lost. Check your task before retrying.");
      }
    });
  }
  return (
    <>
      {!online && (
        <p className="text-sm text-muted">
          Offline · Keep this page open to confirm pending completions after
          reconnecting.
        </p>
      )}
      {queue.map((task) => (
        <div
          key={task.id}
          className="flex flex-wrap items-center gap-3 rounded-xl bg-accent p-3 text-sm"
        >
          <p className="min-w-0 flex-1">Pending · {task.title}</p>
          <button
            disabled={!online || pending}
            className="font-semibold text-primary underline disabled:opacity-60"
            onClick={() => submit(task)}
          >
            Confirm completion
          </button>
          <button disabled={pending} onClick={() => remove(task)}>
            Discard
          </button>
        </div>
      ))}
      {tasks.length ? (
        <ul className="divide-y divide-line">
          {tasks.map((t) => (
            <li className="flex items-center gap-2 py-2.5" key={t.id}>
              <button
                type="button"
                disabled={pending || queue.some((q) => q.id === t.id)}
                aria-label={"Complete " + t.title}
                className="grid size-9 shrink-0 place-items-center rounded-full text-primary hover:bg-accent"
                onClick={() => act(t, "complete")}
              >
                <span className="size-5 rounded-full border-2 border-input hover:bg-primary" />
              </button>
              <div className="min-w-0 flex-1 font-medium">
                {t.title}
                {t.due && t.due < today && (
                  <p className="text-xs text-muted">Due {t.due}</p>
                )}
              </div>
              <button
                type="button"
                disabled={pending || !online}
                title="Start a 25-minute focus timer"
                aria-label={"Focus on " + t.title}
                className="rounded-xl p-2.5 text-primary hover:bg-accent"
                onClick={() => act(t, "focus")}
              >
                <Icon name="timer" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-sm text-muted">
          No ready tasks due today. Add a priority or plan a goal.
        </p>
      )}
      <div
        aria-live="polite"
        className="flex items-center gap-3 text-sm text-muted"
      >
        {feedback}
        {undo && (
          <button
            type="button"
            disabled={pending || !online}
            className="font-semibold text-primary underline"
            onClick={() => act(undo, "undo")}
          >
            Undo
          </button>
        )}
      </div>
    </>
  );
}
