"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { reviewWeek } from "./actions";
import { Consent } from "./conversation";

export function WeeklyCoach({ available }: { available: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof reviewWeek>>>();
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  return (
    <section className="panel space-y-3">
      <h2 className="text-lg font-semibold">Adjust my week</h2>
      <p className="text-sm text-muted">
        Compare your past seven days of focus and completions with what you
        planned.
      </p>
      <Consent available={available} enabled={enabled} change={setEnabled} />
      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(false);
            try {
              setResult(await reviewWeek(enabled));
            } catch {
              setError(true);
            }
          })
        }
      >
        {pending ? "Reviewing…" : "Review my week"}
      </Button>
      <div aria-live="polite">
        {error
          ? "Could not reach your workspace."
          : result && (
              <div className="space-y-3">
                <p className="text-sm text-muted">
                  {result.source} · {result.summary}
                </p>
                <p>{result.value.advice}</p>
                <Link
                  className="font-semibold text-primary underline"
                  href={"/workspace/roadmap?gap=" + result.value.breakMinutes}
                >
                  Plan with {result.value.breakMinutes}-minute breaks →
                </Link>
                <p className="text-xs text-muted">
                  Choose Replan upcoming tasks to adjust existing bookings or
                  Preview roadmap to fit new work around them. Review before
                  approving.
                </p>
              </div>
            )}
      </div>
    </section>
  );
}
