"use client";

import { useState, type FormEvent } from "react";
import { createAuthClient } from "better-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const auth = createAuthClient();

export function LocalAuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const name = String(data.get("name") ?? "").trim();
    setBusy(true);
    setError("");
    try {
      const result =
        mode === "signup"
          ? await auth.signUp.email({ name, email, password })
          : await auth.signIn.email({ email, password });
      if (result.error) {
        setError(
          result.error.status === 429
            ? "Too many requests. Wait a moment and try again."
            : "Account request failed. Check your details and try again.",
        );
        return;
      }
      router.replace("/account");
      router.refresh();
    } catch {
      setError("Unable to connect. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-2";

  return (
    <section className="space-y-4 rounded-xl border border-line bg-surface p-5">
      <p className="text-sm text-muted">
        Local development only. Email verification and recovery are unavailable.
        Use a synthetic email and a unique test password.
      </p>
      <form className="space-y-4" onSubmit={submit}>
        {mode === "signup" && (
          <label className="block space-y-1">
            <span>Name</span>
            <input
              name="name"
              required
              maxLength={80}
              autoComplete="name"
              className={inputClass}
            />
          </label>
        )}
        <label className="block space-y-1">
          <span>Email</span>
          <input
            name="email"
            required
            type="email"
            autoComplete="email"
            maxLength={254}
            className={inputClass}
          />
        </label>
        <label className="block space-y-1">
          <span>Password</span>
          <input
            name="password"
            required
            type="password"
            minLength={12}
            maxLength={128}
            autoComplete={
              mode === "signup" ? "new-password" : "current-password"
            }
            className={inputClass}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={busy}>
          {mode === "signup" ? "Create local account" : "Sign in"}
        </Button>
      </form>
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() => {
          setMode(mode === "signup" ? "signin" : "signup");
          setError("");
        }}
      >
        {mode === "signup" ? "Already have an account" : "Create an account"}
      </Button>
    </section>
  );
}
