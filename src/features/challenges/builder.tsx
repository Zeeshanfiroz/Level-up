"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { civilDate, shiftDate } from "@/features/routines/schedule";
import {
  challengeInput,
  jobDays,
  jobTargets,
  jobSchedule,
  type Slot,
} from "./model";
import { startChallenge } from "./actions";
import { Slots, field, section } from "./schedule";

type Mode = "personal" | "job_ready";

export function ChallengeBuilder({
  today,
  budget,
}: {
  today: string;
  budget: number;
}) {
  const [mode, choose] = useState<Mode | null>(null);
  if (!mode)
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <section className={section}>
          <h2 className="text-xl font-semibold">Personal challenge</h2>
          <p>Choose your own outcome, dates, daily routine and targets.</p>
          <Button onClick={() => choose("personal")}>Build my own</Button>
        </section>
        <section className={section}>
          <h2 className="text-xl font-semibold">30-Day Job-Ready Challenge</h2>
          <p>
            Preview a software interview plan with 30 daily milestones, study
            blocks and optional practice trackers.
          </p>
          <Button variant="outline" onClick={() => choose("job_ready")}>
            Preview Job-Ready
          </Button>
        </section>
      </div>
    );
  return (
    <Editor
      job={mode === "job_ready"}
      today={today}
      budget={budget}
      back={() => choose(null)}
    />
  );
}

function Editor({
  job,
  today,
  budget,
  back,
}: {
  job: boolean;
  today: string;
  budget: number;
  back: () => void;
}) {
  const router = useRouter(),
    request = useRef("");
  const [slots, update] = useState<Slot[]>(job ? jobSchedule : []);
  const [start, setStart] = useState(today);
  const [days, setDays] = useState(30);
  const [message, setMessage] = useState("");
  const [pending, run] = useTransition();
  const [plan, setPlan] = useState(
    job
      ? jobDays.map((title, i) => ({ title, day: i + 1 }))
      : [{ day: 1, title: "Define my first step" }],
  );
  const [targets, setTargets] = useState(job ? jobTargets : []);
  const validStart =
    civilDate.safeParse(start).success && start <= "9998-09-30";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        request.current ||= crypto.randomUUID();
        const data = challengeInput.safeParse({
          id: request.current,
          title: new FormData(e.currentTarget).get("title"),
          start,
          days,
          mode: job ? "job_ready" : "personal",
          slots,
          daysPlan: plan,
          targets,
        });
        if (!data.success) {
          setMessage(
            "Check dates, milestone titles, positive targets and schedule overlaps.",
          );
          return;
        }
        run(async () => {
          try {
            if (!(await startChallenge(data.data))) {
              setMessage("Check your challenge details and try again.");
              return;
            }
            router.push("/workspace/goals/" + data.data.id);
          } catch {
            setMessage(
              "Could not reach your workspace. Retry to check this request.",
            );
          }
        });
      }}
    >
      <fieldset disabled={pending} className="min-w-0 space-y-5">
        <button
          className="text-primary underline"
          type="button"
          onClick={() => {
            if (
              window.confirm(
                "Discard this preview and choose another challenge?",
              )
            )
              back();
          }}
        >
          Change template
        </button>
        <label className="block">
          Challenge title
          <input
            className={field}
            name="title"
            maxLength={120}
            required
            defaultValue={job ? "30-Day Job-Ready Challenge" : ""}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            Start date
            <input
              type="date"
              required
              min="1900-01-01"
              max="9998-09-30"
              className={field}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label>
            Duration
            <select
              className={field}
              disabled={job}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            >
              {[30, 60, 90].map((n) => (
                <option key={n} value={n}>
                  {n} days
                </option>
              ))}
            </select>
          </label>
        </div>
        {validStart && (
          <p>
            Through {shiftDate(start, days - 1)} · {plan.length} milestones ·{" "}
            {targets.length} metrics
          </p>
        )}
        <details className={section} open>
          <summary className="cursor-pointer font-semibold">
            Daily schedule template
          </summary>
          <Slots value={slots} update={update} budget={budget} />
        </details>
        <details className={section}>
          <summary className="cursor-pointer font-semibold">
            Milestone preview ({plan.length})
          </summary>
          {plan.map((m, i) => (
            <div
              className="grid gap-2 sm:grid-cols-[6rem_1fr_auto] sm:items-end"
              key={i}
            >
              <label>
                Day
                <input
                  type="number"
                  className={field}
                  min={1}
                  max={days}
                  value={m.day || ""}
                  onChange={(e) =>
                    setPlan(
                      plan.map((item, j) =>
                        j === i
                          ? { ...item, day: Number(e.target.value) }
                          : item,
                      ),
                    )
                  }
                />
              </label>
              <label>
                Milestone {i + 1}{" "}
                {validStart &&
                  m.day >= 1 &&
                  m.day <= days &&
                  " · " + shiftDate(start, m.day - 1)}
                <input
                  className={field}
                  maxLength={120}
                  value={m.title}
                  onChange={(e) =>
                    setPlan(
                      plan.map((item, j) =>
                        i === j ? { ...item, title: e.target.value } : item,
                      ),
                    )
                  }
                />
              </label>
              <Button
                type="button"
                variant="outline"
                disabled={plan.length === 1}
                onClick={() => setPlan(plan.filter((_, j) => i !== j))}
              >
                Remove
              </Button>
            </div>
          ))}
          {plan.length < 90 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setPlan([...plan, { title: "", day: days }])}
            >
              Add milestone
            </Button>
          )}
        </details>
        <details className={section}>
          <summary className="cursor-pointer font-semibold">
            Progress targets ({targets.length})
          </summary>
          {job && (
            <p>
              Aim for 100–120 DSA problems, or set your own target. Update
              readings from your goal. Timer activity is tracked separately.
            </p>
          )}
          {targets.map((t, i) => (
            <div
              key={i}
              className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end"
            >
              {(["name", "unit", "target"] as const).map((k) => (
                <label key={k}>
                  {k === "name" ? "Metric" : k === "target" ? "Target" : "Unit"}
                  <input
                    type={k === "target" ? "number" : "text"}
                    step={k === "target" ? "any" : undefined}
                    className={field}
                    value={t[k] || ""}
                    onChange={(e) =>
                      setTargets(
                        targets.map((v, j) =>
                          j === i
                            ? {
                                ...v,
                                [k]:
                                  k === "target"
                                    ? Number(e.target.value)
                                    : e.target.value,
                              }
                            : v,
                        ),
                      )
                    }
                  />
                </label>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() => setTargets(targets.filter((_, j) => i !== j))}
              >
                Remove
              </Button>
            </div>
          ))}
          {targets.length < 20 && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setTargets([...targets, { name: "", target: 1, unit: "" }])
              }
            >
              Add a target
            </Button>
          )}
        </details>
        <p>
          Creating this goal saves the preview. No hours are booked and your
          availability stays the same.
        </p>
        <Button type="submit">
          {pending ? "Creating…" : "Create challenge"}
        </Button>
        <p role="status">{message}</p>
      </fieldset>
    </form>
  );
}
