"use client";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { changePlan } from "./actions";

export function PlanForm({
  action,
  id,
  button,
  children,
  confirmText,
}: {
  action: string;
  id?: string;
  button: string;
  children?: ReactNode;
  confirmText?: string;
}) {
  const [pending, start] = useTransition(),
    [message, setMessage] = useState("");
  const requestId = useRef("");
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (confirmText && !window.confirm(confirmText)) return;
        const form = event.currentTarget,
          data = new FormData(form);
        requestId.current ||= crypto.randomUUID();
        data.set("id", id ?? requestId.current);
        data.set("action", action);
        setMessage("");
        start(async () => {
          try {
            const result = await changePlan(data);
            setMessage(result.message);
            if (result.ok && !id) {
              form.reset();
              requestId.current = "";
            }
          } catch {
            setMessage("Could not reach the workspace. Try again.");
          }
        });
      }}
    >
      <fieldset disabled={pending} className="space-y-3">
        {children}
        {action === "block" && message.startsWith("Workload warning.") && (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="allowOverBudget" value="yes" />
            {message.includes("outside your availability")
              ? "Schedule despite the workload warning"
              : "Schedule above my daily budget"}
          </label>
        )}
        <Button type="submit" variant="outline" size="sm">
          {button}
        </Button>
      </fieldset>
      <p role="status" className="text-sm">
        {message}
      </p>
    </form>
  );
}
