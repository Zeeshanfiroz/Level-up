"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { editSchedule } from "./actions";
import type { Step } from "@/features/roadmap/model";

export function Consent({
  available,
  enabled,
  change,
}: {
  available: boolean;
  enabled: boolean;
  change: (v: boolean) => void;
}) {
  return available ? (
    <label className="flex gap-2 text-sm text-muted">
      <input
        type="checkbox"
        checked={enabled}
        onChange={(e) => change(e.target.checked)}
      />
      Use AI for this request. Shares the submitted text and relevant steps or
      weekly totals with the configured provider.
    </label>
  ) : (
    <p className="text-xs text-muted">
      Local coach · No data sent to an AI provider
    </p>
  );
}

export function Conversation({
  items,
  apply,
  available,
}: {
  items: Step[];
  apply: (steps: Step[]) => void;
  available: boolean;
}) {
  const [enabled, setEnabled] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [before, setBefore] = useState<Step[] | null>(null);
  return (
    <form
      className="space-y-3 rounded-2xl bg-accent p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || !message.trim()) return;
        setStatus("");
        start(async () => {
          try {
            const result = await editSchedule({
              items,
              message,
              useAI: enabled,
            });
            if (!result.items) {
              setStatus(
                "Try “Move step 1 to 14:30”, “Skip step 2” or “Move all 15 minutes later”.",
              );
              return;
            }
            setBefore(items);
            apply(result.items);
            setStatus(
              result.source +
                " · Check the changes below. Your calendar is unchanged.",
            );
            setMessage("");
          } catch {
            setStatus("Check the steps or connection and try again.");
          }
        });
      }}
    >
      <label className="font-semibold" htmlFor="change-draft">
        Adjust with Coach
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="change-draft"
          className="field min-w-0 flex-1 basis-52"
          value={message}
          maxLength={300}
          required
          placeholder="Move step 1 to 14:30"
          onChange={(e) => setMessage(e.target.value)}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Editing…" : "Preview edit"}
        </Button>
        {before && (
          <Button
            variant="outline"
            type="button"
            disabled={pending}
            onClick={() => {
              apply(before);
              setBefore(null);
              setStatus("Last suggestion undone.");
            }}
          >
            Undo
          </Button>
        )}
      </div>
      <Consent available={available} enabled={enabled} change={setEnabled} />
      <p aria-live="polite" className="text-sm">
        {status}
      </p>
    </form>
  );
}
