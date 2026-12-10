import Link from "next/link";
import { ThemePicker } from "@/components/ui/theme-picker";
import { Button } from "@/components/ui/button";

const steps = [
  ["Plan", "Choose a concrete next action."],
  ["Execute", "Complete your daily missions."],
  ["Measure", "Review actual completion."],
  ["Reflect and adapt", "Adjust your next plan."],
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-6 sm:px-10">
      <header className="flex items-center justify-between gap-3 border-b border-line py-6">
        <span className="text-xl font-bold tracking-tight">
          LevelUp<span className="text-primary">.</span>
        </span>
        <nav
          aria-label="Workspace"
          className="flex flex-wrap items-center justify-end gap-3"
        >
          <Button asChild variant="outline" size="sm">
            <Link href="/guest">Try guest workspace</Link>
          </Button>
          <Link
            href="/workspace"
            className="text-sm font-semibold text-primary"
          >
            My workspace
          </Link>
        </nav>
      </header>
      <section className="grid flex-1 items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div className="space-y-6">
          <p className="text-sm font-semibold tracking-wide text-primary">
            PERSONAL GROWTH OS
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            Turn your goals into daily missions.
          </h1>
          <p className="max-w-lg text-lg leading-relaxed text-muted">
            Make a plan, do meaningful work, and see the progress you actually
            earned. Start with one small task today.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Button asChild>
              <Link href="/guest">Start planning</Link>
            </Button>
            <span className="text-sm text-muted">
              No account required for guest mode.
            </span>
          </div>
        </div>
        <section
          aria-label="The LevelUp method"
          className="rounded-2xl border border-line bg-surface p-6 sm:p-8"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            The growth loop
          </p>
          <ol className="mt-5 divide-y divide-line">
            {steps.map(([title, description], index) => (
              <li key={title} className="flex gap-4 py-5">
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent font-semibold text-primary"
                >
                  {index + 1}
                </span>
                <div>
                  <h2 className="font-semibold">{title}</h2>
                  <p className="mt-1 text-sm text-muted">{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </section>
      <footer className="flex flex-wrap justify-between gap-3 border-t border-line py-6 text-sm text-muted">
        <span>LevelUp · Development preview</span>
        <ThemePicker />
        <a href="/api/health" className="underline underline-offset-4">
          Check service health
        </a>
      </footer>
    </main>
  );
}
