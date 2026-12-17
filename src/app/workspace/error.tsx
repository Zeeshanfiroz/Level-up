"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg space-y-5 px-6 py-10">
      <h1 className="text-2xl font-semibold">This page couldn’t load</h1>
      <p role="alert">
        Check your connection and try again. If you just saved a change, check
        its status before repeating it.
      </p>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
      <Link className="ml-4 text-primary underline" href="/workspace">
        Return to overview
      </Link>
    </main>
  );
}
