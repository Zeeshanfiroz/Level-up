"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  clockText,
  elapsedAt,
  type ActiveTimer,
  type FocusChange,
} from "./model";
import { saveFocus } from "./actions";

const field =
  "mt-1 block w-full rounded-md border border-input bg-background p-2";
const channelName = "levelup-focus-changed";

function useFocusClock(serverTime: number, ticking: boolean) {
  const [clock, setClock] = useState({ base: serverTime, now: serverTime });
  useEffect(() => {
    if (!ticking) return;
    const offset = serverTime - Date.now();
    const tick = () => setClock({ base: serverTime, now: Date.now() + offset });
    const interval = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [serverTime, ticking]);
  return ticking && clock.base === serverTime ? clock.now : serverTime;
}

function TimerAlerts({ eventKey }: { eventKey: string | null }) {
  const [sound, setSound] = useState(false);
  const [notify, setNotify] = useState(false);
  const [feedback, setFeedback] = useState("");
  const audio = useRef<AudioContext | null>(null);
  const played = useRef<string | null>(null);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  useEffect(() => {
    if (!eventKey || played.current === eventKey) return;
    played.current = eventKey;
    const ctx = audio.current;
    if (sound && ctx && ctx.state === "running") {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      tone.connect(gain).connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.5);
    }
    if (
      notify &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        new Notification("LevelUp", {
          body: eventKey.startsWith("break/")
            ? "Your break is over."
            : "Your focus time is up.",
          tag: "levelup-timer",
        });
      } catch {
        setTimeout(
          () => setFeedback("This browser could not show a notification."),
          0,
        );
      }
    }
  }, [eventKey, notify, sound]);
  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={sound}
            onChange={async (event) => {
              if (!event.target.checked) {
                setSound(false);
                return;
              }
              try {
                audio.current ??= new AudioContext();
                await audio.current.resume();
                setSound(true);
                setFeedback("");
              } catch {
                setFeedback("Audio is unavailable on this device.");
              }
            }}
          />
          Play a chime
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={notify}
            onChange={async (event) => {
              if (!event.target.checked) {
                setNotify(false);
                return;
              }
              try {
                if (
                  "Notification" in window &&
                  (await Notification.requestPermission()) === "granted"
                ) {
                  setNotify(true);
                  setFeedback("");
                  return;
                }
              } catch {
                /* The browser can block notification requests. */
              }
              setFeedback(
                "Notifications are unavailable. Check your browser permissions.",
              );
            }}
          />
          Browser alert
        </label>
      </div>
      <p className="text-muted">
        Alerts apply to this open tab. Your device may silence them.
      </p>
      {feedback && <p role="status">{feedback}</p>}
    </div>
  );
}

export function FocusTimer({
  active,
  tasks,
  goals,
  serverTime,
  breakUntil,
}: {
  active: ActiveTimer | null;
  tasks: { id: string; title: string }[];
  goals: { id: string; title: string }[];
  serverTime: number;
  breakUntil: number;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState("pomodoro");
  const requestId = useRef("");
  const [draft, setDraft] = useState<{
    id: string;
    original: string;
    text: string;
  } | null>(null);
  const edit = draft && draft.id === active?.id ? draft : null;
  const channel = useRef<BroadcastChannel | null>(null);
  const now = useFocusClock(
    serverTime,
    active ? Boolean(active.runningSince) : breakUntil > serverTime,
  );
  const elapsed = active ? elapsedAt(active, now) : 0;
  const ready = active && elapsed >= (active.targetMs ?? 86_400_000);
  const remaining = active?.targetMs
    ? Math.ceil((active.targetMs - elapsed) / 1000) * 1000
    : elapsed;
  const onBreak = !active && breakUntil > now;
  const alertKey = ready
    ? active.id
    : !active && breakUntil > serverTime && !onBreak
      ? "break/" + breakUntil
      : null;

  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === "visible" && navigator.onLine)
        router.refresh();
    };
    const shared =
      "BroadcastChannel" in window ? new BroadcastChannel(channelName) : null;
    channel.current = shared;
    if (shared) shared.onmessage = sync;
    const interval = window.setInterval(sync, 30_000);
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      shared?.close();
      window.clearInterval(interval);
      window.removeEventListener("online", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [router]);

  function send(input: unknown) {
    setMessage("");
    start(async () => {
      try {
        const result = await saveFocus(input);
        setMessage(result.message);
        if (result.ok) {
          requestId.current = "";
          setDraft(null);
        }
        channel.current?.postMessage("refresh");
      } catch {
        setMessage(
          "Could not confirm this change. Reconnect and check the timer before retrying.",
        );
      }
    });
  }
  function change(action: FocusChange["action"]) {
    if (!active) return;
    if (edit && edit.original !== active.note && edit.text !== active.note) {
      if (
        !window.confirm(
          "Your note changed on another device. Replace it with the text shown here?",
        )
      )
        return;
    }
    if (
      action === "cancel" &&
      !window.confirm(
        "Cancel this session? It will be marked cancelled in your history.",
      )
    )
      return;
    send({
      id: active.id,
      revision: active.revision,
      action,
      note: edit?.text ?? active.note,
    });
  }

  return (
    <section className="space-y-4 rounded-xl border border-line bg-surface p-5">
      {active ? (
        <div key={active.id} className="space-y-4">
          <h2 className="text-xl font-semibold wrap-anywhere">
            {active.subject}
          </h2>
          {active.goal && (
            <p className="wrap-anywhere">Goal · {active.goal.title}</p>
          )}
          {active.task && (
            <p className="wrap-anywhere">Task · {active.task.title}</p>
          )}
          <div className="space-y-2 py-3 text-center">
            <p className="text-muted">
              {ready
                ? "Time is up"
                : active.runningSince
                  ? "Focusing"
                  : "Paused"}{" "}
              · {active.mode}
            </p>
            <p
              role="timer"
              aria-label={active.targetMs ? "Time left" : "Elapsed time"}
              className="text-5xl font-semibold tracking-tight tabular-nums sm:text-7xl"
            >
              {clockText(remaining)}
            </p>
            {active.targetMs && (
              <progress
                className="w-full max-w-sm accent-primary"
                aria-label="Session progress"
                value={elapsed}
                max={active.targetMs}
              />
            )}
            <p className="text-sm text-muted">
              {active.breakMinutes
                ? active.breakMinutes + " min break after finishing"
                : "No break scheduled"}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {!ready && (
              <Button
                disabled={pending}
                onClick={() => change(active.runningSince ? "pause" : "resume")}
              >
                {active.runningSince ? "Pause" : "Resume"}
              </Button>
            )}
            <Button
              disabled={pending || elapsed < (active.targetMs ?? 1000)}
              onClick={() => change("finish")}
            >
              Finish session
            </Button>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => change("cancel")}
            >
              Cancel session
            </Button>
          </div>
          <label className="block">
            Distraction note
            <textarea
              className={field}
              onChange={(event) =>
                setDraft({
                  id: active.id,
                  original: edit?.original ?? active.note,
                  text: event.target.value,
                })
              }
              maxLength={500}
              value={edit?.text ?? active.note}
              disabled={pending}
            />
          </label>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => change("note")}
          >
            Save note
          </Button>
        </div>
      ) : (
        <>
          {onBreak && (
            <div className="space-y-1 text-center">
              <h2 className="font-medium">Scheduled break</h2>
              <p
                role="timer"
                aria-label="Break remaining"
                className="text-4xl font-semibold tabular-nums"
              >
                {clockText(Math.ceil((breakUntil - now) / 1000) * 1000)}
              </p>
            </div>
          )}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              requestId.current ||= crypto.randomUUID();
              send({
                id: requestId.current,
                subject: data.get("subject"),
                mode,
                taskId: data.get("taskId") || null,
                goalId: data.get("goalId") || null,
                breakMinutes: Number(data.get("breakMinutes")),
                ...(mode === "custom"
                  ? { minutes: Number(data.get("minutes")) }
                  : {}),
              });
            }}
          >
            <fieldset
              disabled={pending}
              className="grid min-w-0 gap-4 sm:grid-cols-2"
            >
              <label>
                Subject
                <input
                  required
                  name="subject"
                  maxLength={80}
                  className={field}
                  placeholder="What will you work on?"
                />
              </label>
              <label className="min-w-0">
                Linked task
                <select name="taskId" className={field}>
                  <option value="">No task</option>
                  {tasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0">
                Focus goal
                <select className={field} name="goalId">
                  <option value="">Use the task’s goal if available</option>
                  {goals.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Timer mode
                <select
                  className={field}
                  value={mode}
                  onChange={(event) => setMode(event.target.value)}
                >
                  <option value="pomodoro">Pomodoro · 25 min</option>
                  <option value="stopwatch">Stopwatch</option>
                  <option value="custom">Custom countdown</option>
                </select>
              </label>
              {mode === "custom" && (
                <label>
                  Focus minutes
                  <input
                    className={field}
                    type="number"
                    min={1}
                    max={240}
                    name="minutes"
                    required
                    defaultValue={45}
                  />
                </label>
              )}
              <label>
                Break minutes
                <input
                  className={field}
                  type="number"
                  name="breakMinutes"
                  min={0}
                  max={60}
                  required
                  defaultValue={5}
                />
              </label>
              <Button className="sm:col-span-2" type="submit">
                {onBreak ? "End break and start focus" : "Start focus"}
              </Button>
            </fieldset>
          </form>
          <p className="text-sm text-muted">
            Finish a session of at least one minute to earn 10 XP. Stopwatches
            stop counting at 24 hours.
          </p>
        </>
      )}
      <TimerAlerts eventKey={alertKey} />
      <p role="status" className="text-sm">
        {pending ? "Saving…" : message}
      </p>
    </section>
  );
}
