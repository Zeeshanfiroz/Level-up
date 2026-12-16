"use client";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { changePersonalReward } from "./actions";

export function PersonalRewards({
  items,
  xp,
}: {
  items: {
    id: string;
    title: string;
    threshold: number;
    claimedAt: Date | null;
  }[];
  xp: number;
}) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const requestId = useRef("");
  function submit(data: FormData, form?: HTMLFormElement) {
    start(async () => {
      try {
        const result = await changePersonalReward(data);
        setMessage(result.message);
        if (result.ok && form) {
          form.reset();
          requestId.current = "";
        }
      } catch {
        setMessage("Could not save this change. Try again.");
      }
    });
  }
  function change(id: string, operation: "claim" | "remove") {
    if (
      operation === "remove" &&
      !window.confirm("Remove this personal reward?")
    )
      return;
    const data = new FormData();
    data.set("id", id);
    data.set("operation", operation);
    submit(data);
  }
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Personal rewards</h2>
      <p>
        Choose something to celebrate when you reach your XP target. Claiming it
        keeps your XP.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget,
            data = new FormData(form);
          requestId.current ||= crypto.randomUUID();
          data.set("id", requestId.current);
          data.set("operation", "create");
          submit(data, form);
        }}
      >
        <fieldset disabled={pending} className="flex flex-wrap items-end gap-3">
          <label>
            Reward name
            <input
              className="block rounded border border-input bg-surface p-2"
              name="title"
              maxLength={120}
              required
            />
          </label>
          <label>
            XP target
            <input
              className="block w-28 rounded border border-input bg-surface p-2"
              name="threshold"
              type="number"
              min="1"
              max="1000000"
              required
            />
          </label>
          <Button type="submit">Add reward</Button>
        </fieldset>
      </form>
      <ul className="divide-y divide-line">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 py-2">
            <span>
              {item.title} · {item.threshold} XP
            </span>
            {item.claimedAt ? (
              <span>Claimed</span>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={pending || xp < item.threshold}
                aria-label={"Claim " + item.title}
                onClick={() => change(item.id, "claim")}
              >
                Claim
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              aria-label={"Remove " + item.title}
              onClick={() => change(item.id, "remove")}
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <p role="status">{message}</p>
    </section>
  );
}
