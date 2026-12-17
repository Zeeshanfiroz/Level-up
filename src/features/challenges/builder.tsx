"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { PlanTimeline } from "@/features/planning/timeline";
import { timelineValues, type Timeline } from "@/features/planning/dates";
import { PlanItems, type PlanItem } from "./plan-items";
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
  personal = false,
  today,
  budget,
}: {
  personal?: boolean;
  today: string;
  budget: number;
}) {
  const [mode, choose] = useState<Mode | null>(personal ? "personal" : null);
  if (!mode)
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <section className={section}>
          <h2 className="text-xl font-semibold">Personal plan</h2>
          <p>
            Set dates, milestones and tasks for exams, fitness, learning a skill
            or finishing a project.
          </p>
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
  const [timeline, changeTimeline] = useState<Timeline>({
    start: today,
    basis: "days",
    value: "30",
  });
  const { start } = timeline;
  const { days, end } = timelineValues(timeline);
  const [tasks, setTasks] = useState<PlanItem[]>([]);
  const [message, setMessage] = useState("");
  const [pending, run] = useTransition();
  const [plan, setPlan] = useState<PlanItem[]>(
    job ? jobDays.map((title, i) => ({ title, day: i + 1 })) : [],
  );
  const [targets, setTargets] = useState(job ? jobTargets : []);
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
          tasks,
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
              setMessage("Check your plan details and try again.");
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
            if (window.confirm("Discard this preview and choose another plan?"))
              back();
          }}
        >
          Change template
        </button>
        <label className="block">
          {job ? "Challenge title" : "Plan title"}
          <input
            className={field}
            name="title"
            maxLength={120}
            required
            defaultValue={job ? "30-Day Job-Ready Challenge" : ""}
          />
        </label>
        {job ? (
          <label className="block">
            Start date
            <input
              type="date"
              min="1900-01-01"
              max="9998-12-02"
              required
              className={field}
              value={start}
              onChange={(e) =>
                changeTimeline({ ...timeline, start: e.target.value })
              }
            />
          </label>
        ) : (
          <PlanTimeline value={timeline} onChange={changeTimeline} />
        )}
        {days && (
          <p className="font-medium">
            Through {end} · {plan.length} milestones · {tasks.length} tasks ·{" "}
            {targets.length} metrics
          </p>
        )}
        <PlanItems
          kind="Milestone"
          items={plan}
          update={setPlan}
          start={start}
          days={days}
          template={job}
        />
        <PlanItems
          kind="Task"
          items={tasks}
          update={setTasks}
          start={start}
          days={days}
        />
        <details className={section} open>
          <summary className="cursor-pointer font-semibold">
            Daily schedule template
          </summary>
          <Slots value={slots} update={update} budget={budget} />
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
          {pending ? "Creating…" : job ? "Create challenge" : "Create plan"}
        </Button>
        <p role="status">{message}</p>
      </fieldset>
    </form>
  );
}
