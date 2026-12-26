"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type Booking = { id: string; title: string; start: number };
export function Reminders({ bookings }: { bookings: Booking[] }) {
  const [lead, setLead] = useState(0);
  const [alert, setAlert] = useState("");
  const [feedback, setFeedback] = useState("");
  const sent = useRef(new Set<string>());
  useEffect(() => {
    if (!lead) return;
    function notify() {
      for (const b of bookings) {
        const remaining = b.start - Date.now();
        const id = b.id + ":" + b.start;
        if (remaining < 0 || remaining > lead * 60000 || sent.current.has(id))
          continue;
        sent.current.add(id);
        setAlert(
          b.title + " starts in " + Math.ceil(remaining / 60000) + " min.",
        );
        if ("Notification" in window && Notification.permission === "granted") {
          try {
            new Notification("LevelUp", {
              body: "A scheduled block is about to start.",
              tag: "levelup-block",
            });
          } catch {
            /* Keep the visible alert. */
          }
        }
      }
    }
    notify();
    const timer = setInterval(notify, 15000);
    document.addEventListener("visibilitychange", notify);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", notify);
    };
  }, [bookings, lead]);
  if (!bookings.length) return null;
  return (
    <div className="space-y-2 text-sm">
      <label className="flex flex-wrap items-center justify-between gap-2">
        Remind me
        <select
          className="rounded-lg border border-input bg-surface px-2 py-2"
          value={lead}
          onChange={(e) => {
            setLead(Number(e.target.value));
            setAlert("");
            setFeedback("");
          }}
        >
          <option value={0}>Off</option>
          {[5, 10, 15].map((n) => (
            <option key={n} value={n}>
              {n} min before
            </option>
          ))}
        </select>
      </label>
      {lead > 0 && (
        <>
          <p className="text-muted">
            Alerts for the bookings shown while Today is open.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                setFeedback(
                  "Notification" in window &&
                    (await Notification.requestPermission()) === "granted"
                    ? "Browser alerts enabled."
                    : "Only in-page alerts available.",
                );
              } catch {
                setFeedback("Only in-page alerts available.");
              }
            }}
          >
            Enable browser alerts
          </Button>
          <p className="text-muted">{feedback}</p>
        </>
      )}
      <p role="alert" className="font-semibold text-primary">
        {alert}
      </p>
    </div>
  );
}
