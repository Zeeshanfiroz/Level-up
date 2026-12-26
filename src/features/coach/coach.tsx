"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { WindowEditor } from "@/features/roadmap/controls";
import { windows, type Availability } from "@/features/roadmap/model";
import { askGoal, proposeGoal, confirmGoal } from "./actions";
import { Consent } from "./conversation";
import { type Outline } from "./model";

type Props = {
  available: boolean;
  draft: boolean;
  version: number;
  today: string;
  deadline: string;
  zone: string;
  budget: number;
  revision: number;
  hours: Availability;
};
export function Coach(props: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [goal, setGoal] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [deadline, setDeadline] = useState(props.deadline);
  const [minutes, setMinutes] = useState(Math.min(props.budget, 25));
  const [gap, setGap] = useState(5);
  const [hours, setHours] = useState(
    props.hours.length
      ? props.hours
      : [1, 2, 3, 4, 5].map((weekday) => ({
          weekday,
          from: "09:00",
          to: "10:00",
        })),
  );
  const [plan, setPlan] = useState<Outline>();
  const [metric, setMetric] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [id, setId] = useState("");
  const [source, setSource] = useState("");
  const [error, setError] = useState("");
  if (props.draft)
    return (
      <section className="panel space-y-4">
        <h2 className="text-xl font-semibold">
          There’s a plan waiting for you
        </h2>
        <p>
          Adjust your draft with Coach, approve it or discard it before starting
          another goal.
        </p>
        <Button asChild>
          <Link href="/workspace/roadmap">Review draft</Link>
        </Button>
      </section>
    );
  return (
    <form
      className="panel space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (pending) return;
        setError("");
        start(async () => {
          try {
            if (!question) {
              const result = await askGoal({ goal, useAI: enabled });
              setQuestion(result.value.question);
              setSource(result.source);
              setEnabled(false);
            } else if (!plan) {
              const result = await proposeGoal({
                data: { goal, answer, deadline, minutes },
                question,
                useAI: enabled,
              });
              setPlan(result.value);
              setSource(result.source);
              setId(crypto.randomUUID());
            } else {
              if (!hours.length || !windows.safeParse(hours).success) {
                setError(
                  "Add at least one available window. Check that hours do not overlap.",
                );
                return;
              }
              const issue = await confirmGoal({
                id,
                goal,
                deadline,
                tasks: plan.tasks,
                breakMinutes: gap,
                metric: metric
                  ? {
                      name: data.get("name"),
                      unit: data.get("unit"),
                      target: Number(data.get("target")),
                    }
                  : null,
                availability: hours,
                revision: props.revision,
                version: props.version,
              });
              if (issue) setError(issue);
              else router.push("/workspace/roadmap");
            }
          } catch {
            setError("Check your entries and connection, then try again.");
          }
        });
      }}
    >
      <fieldset className="space-y-5" disabled={pending}>
        {!question ? (
          <>
            <label className="block text-xl font-semibold" htmlFor="coach-goal">
              What do you want to achieve?
            </label>
            <textarea
              id="coach-goal"
              className="field w-full resize-none text-lg"
              required
              maxLength={120}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="I want to run my first 5K in six weeks…"
              rows={3}
            />
            <div className="flex flex-wrap gap-2">
              {["Prepare for an exam", "Run a 5K", "Launch my portfolio"].map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    className="rounded-full bg-accent px-3 py-2 text-sm text-accent-foreground"
                    onClick={() => setGoal(t)}
                  >
                    {t}
                  </button>
                ),
              )}
            </div>
          </>
        ) : (
          <>
            <div className="rounded-xl bg-accent p-4 wrap-anywhere">
              <p className="text-xs font-semibold text-muted">Your goal</p>
              <p className="font-semibold">{goal}</p>
            </div>
            <p className="eyebrow">{source}</p>
            {!plan ? (
              <>
                <label className="block font-semibold">
                  {question}
                  <textarea
                    className="field mt-2 w-full"
                    required
                    maxLength={400}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    rows={3}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    Goal deadline
                    <input
                      className="field"
                      type="date"
                      min={props.today}
                      max="9998-12-31"
                      required
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                    />
                  </label>
                  <label>
                    Minutes per session
                    <input
                      className="field"
                      type="number"
                      min="5"
                      max={Math.min(120, props.budget)}
                      required
                      value={minutes || ""}
                      onChange={(e) => setMinutes(Number(e.target.value))}
                    />
                  </label>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold">Your roadmap</h2>
                <p className="text-sm text-muted">
                  Due {deadline} ·{" "}
                  {plan.tasks.reduce((n, t) => n + t.minutes, 0)} minutes total.
                  Each task depends on the previous one.
                </p>
                {plan.tasks.map((t, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-[1fr_auto] items-end gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_auto_auto] sm:items-start sm:border-0 sm:p-0"
                  >
                    <div className="col-span-2 min-w-0 sm:col-span-1">
                      <label htmlFor={"coach-step-" + i}>Step {i + 1}</label>
                      <textarea
                        id={"coach-step-" + i}
                        rows={2}
                        className="field resize-y [field-sizing:content]"
                        required
                        maxLength={120}
                        value={t.title}
                        onChange={(e) =>
                          setPlan({
                            tasks: plan.tasks.map((v, n) =>
                              n === i ? { ...v, title: e.target.value } : v,
                            ),
                          })
                        }
                      />
                    </div>
                    <label className="flex items-center gap-2 sm:block sm:w-22">
                      Minutes
                      <input
                        className="field max-w-22"
                        type="number"
                        required
                        min={5}
                        max={120}
                        value={t.minutes || ""}
                        onChange={(e) =>
                          setPlan({
                            tasks: plan.tasks.map((v, n) =>
                              n === i
                                ? { ...v, minutes: Number(e.target.value) }
                                : v,
                            ),
                          })
                        }
                      />
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      className="sm:mt-7"
                      disabled={plan.tasks.length === 1}
                      aria-label={"Remove step " + (i + 1)}
                      onClick={() =>
                        setPlan({ tasks: plan.tasks.filter((_, n) => n !== i) })
                      }
                    >
                      ×
                    </Button>
                  </div>
                ))}
                {plan.tasks.length < 8 && (
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() =>
                      setPlan({
                        tasks: [...plan.tasks, { title: "", minutes }],
                      })
                    }
                  >
                    Add step
                  </Button>
                )}
                <label className="block">
                  <input
                    type="checkbox"
                    checked={metric}
                    onChange={(e) => setMetric(e.target.checked)}
                  />{" "}
                  Track a custom metric
                </label>
                {metric && (
                  <div className="grid gap-2 sm:grid-cols-3">
                    <label>
                      Metric
                      <input
                        name="name"
                        required
                        maxLength={80}
                        placeholder="Distance"
                        className="field"
                      />
                    </label>
                    <label>
                      Unit
                      <input
                        name="unit"
                        maxLength={32}
                        required
                        placeholder="km"
                        className="field"
                      />
                    </label>
                    <label>
                      Target
                      <input
                        name="target"
                        type="number"
                        step="any"
                        min="0.000001"
                        max="1000000000"
                        required
                        className="field"
                      />
                    </label>
                  </div>
                )}
                <h2 className="text-lg font-semibold">Weekly availability</h2>
                <p className="text-sm text-muted">
                  {props.zone} · {props.budget} min per day shared across all
                  goals.{" "}
                  {props.hours.length
                    ? "Check your saved hours."
                    : "These are suggested hours. Adjust them to fit your week."}
                </p>
                <WindowEditor slots={hours} setSlots={setHours} />
                <label className="block">
                  Break between blocks (minutes)
                  <input
                    className="field max-w-36"
                    type="number"
                    min={0}
                    max={60}
                    required
                    value={gap}
                    onChange={(e) => setGap(Number(e.target.value))}
                  />
                </label>
                <p className="text-sm text-muted">
                  Approval saves this goal, tasks, metric and weekly hours.
                  You’ll preview the next seven days before anything is booked.
                </p>
              </>
            )}
          </>
        )}
        {!plan && (
          <Consent
            available={props.available}
            enabled={enabled}
            change={setEnabled}
          />
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">
            {pending
              ? "Working…"
              : plan
                ? "Approve goal & preview week"
                : question
                  ? "Generate roadmap"
                  : "Continue"}
          </Button>
          {question && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (plan) setPlan(undefined);
                else setQuestion("");
                setError("");
              }}
            >
              Back
            </Button>
          )}
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
