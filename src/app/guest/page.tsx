import Link from "next/link";
import { ThemePicker } from "@/components/ui/theme-picker";
import { GuestWorkspace } from "@/features/guest/workspace";

export const metadata = { title: "Guest workspace · LevelUp" };

export default function GuestPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-4xl px-6 py-8 sm:px-10">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <Link href="/" className="text-xl font-bold tracking-tight">
          LevelUp<span className="text-primary">.</span>
        </Link>
        <span className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-muted">
          Guest · This browser only
        </span>
      </header>
      <GuestWorkspace />
      <footer className="mt-8 border-t border-line pt-5">
        <ThemePicker />
      </footer>
    </main>
  );
}
