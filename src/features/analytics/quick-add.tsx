"use client";
import { useState, useTransition } from "react";
import { useOnline } from "@/features/daily/online";
import { Button } from "@/components/ui/button";
import { changeTasks } from "@/features/tasks/actions";

export function QuickAdd({ today }: { today: string }) {
  const online = useOnline();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [title, setTitle] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (pending || !title.trim()) return;
        setMessage("");
        start(async () => {
          try {
            const result = await changeTasks({
              action: "create",
              fields: {
                title,
                dueDate: today,
                priority: "normal",
                category: null,
                tags: [],
                estimateMinutes: null,
              },
            });
            if (result.ok) setTitle("");
            setMessage(result.ok ? "Added to today’s tasks." : result.message);
          } catch {
            setMessage(
              "Connection lost. Check your tasks before trying again.",
            );
          }
        });
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <input
          required
          disabled={pending}
          maxLength={120}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-label="Task for today"
          id="quick-add"
          placeholder="Add a task for today"
          className="min-w-0 flex-1 rounded-md border border-input bg-surface px-3 py-2"
        />
        <Button disabled={!online || pending || !title.trim()} type="submit">
          {pending ? "Adding…" : "Add task"}
        </Button>
      </div>
      <p aria-live="polite" className="text-sm text-muted">
        {message}
      </p>
    </form>
  );
}
