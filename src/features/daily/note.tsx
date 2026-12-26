"use client";
import { draftPrefix } from "./storage";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { syncDaily } from "./actions";
import { useOnline } from "./online";

type Note = { body: string; revision: number };
export function NotePad({
  today,
  marker,
  saved,
}: {
  today: string;
  marker: string;
  saved: Note;
}) {
  const online = useOnline();
  const [draft, setDraft] = useState<Note>();
  const [feedback, setFeedback] = useState("");
  const [pending, start] = useTransition();
  const key = draftPrefix + marker + ":" + today;
  useEffect(() => {
    // Recover only an explicitly saved draft in this session and tab.
    function restore() {
      try {
        const data: unknown = JSON.parse(sessionStorage.getItem(key) ?? "null");
        if (
          data &&
          typeof data === "object" &&
          "body" in data &&
          typeof data.body === "string" &&
          data.body.length <= 2000 &&
          "revision" in data &&
          typeof data.revision === "number"
        ) {
          setDraft({ body: data.body, revision: data.revision });
          setFeedback("Recovered an unsynced draft in this tab.");
        }
      } catch {
        /* Storage is optional. */
      }
    }
    restore();
  }, [key]);
  const note = draft ?? saved;
  const stale = note.revision !== saved.revision;
  function keep() {
    try {
      sessionStorage.setItem(key, JSON.stringify(note));
      setFeedback(
        "Draft kept in this tab. Save to your account when connected.",
      );
    } catch {
      setFeedback(
        "Storage unavailable. Keep this page open until you reconnect.",
      );
    }
  }
  function reset() {
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* Storage may be disabled. */
    }
    setDraft(undefined);
  }
  return (
    <section className="panel space-y-3">
      <h2 className="text-lg font-semibold">Daily note</h2>
      <textarea
        aria-label="Daily note"
        disabled={pending}
        className="field resize-y"
        maxLength={2000}
        rows={3}
        placeholder="An idea, a win, or something to revisit…"
        value={note.body}
        onChange={(e) => {
          setFeedback("");
          setDraft({ ...note, body: e.target.value });
        }}
      />
      {!online && (
        <p className="text-sm text-muted">
          Offline · Your draft can stay in this tab until you reconnect. Closing
          the tab clears it.
        </p>
      )}
      {stale && (
        <div className="space-y-2 text-sm">
          <p>The saved note changed. Compare your draft with this version.</p>
          <blockquote className="whitespace-pre-wrap">
            {saved.body || "Cleared"}
          </blockquote>
          <Button
            variant="outline"
            onClick={() => {
              reset();
              setFeedback("");
            }}
          >
            Use saved note
          </Button>
          <Button
            variant="outline"
            onClick={() => setDraft({ ...note, revision: saved.revision })}
          >
            Keep my text for review
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          disabled={pending || !draft || stale}
          onClick={() => {
            if (!online) {
              keep();
              return;
            }
            start(async () => {
              try {
                const error = await syncDaily(marker, {
                  ...note,
                  day: today,
                  action: "note",
                });
                if (error) {
                  keep();
                  setFeedback(error + " Copy your text or reload to compare.");
                  return;
                }
                reset();
                setFeedback("Note saved.");
              } catch {
                keep();
              }
            });
          }}
        >
          {pending ? "Saving…" : online ? "Save note" : "Keep draft offline"}
        </Button>
        <p aria-live="polite" className="text-sm text-muted">
          {feedback}
        </p>
      </div>
    </section>
  );
}
