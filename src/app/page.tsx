import Link from "next/link";
import { ThemePicker } from "@/components/ui/theme-picker";
import { Button } from "@/components/ui/button";
import { Icon, Landscape } from "@/components/ui/identity";
import { PublicHeader } from "@/features/account/public-header";
import { getServerEnv } from "@/server/env";

export default function Home() {
  const canSignIn = Boolean(getServerEnv().GOOGLE_CLIENT_ID);
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-10">
      <PublicHeader />
      <div className="grid flex-1 items-center gap-8 py-9 md:grid-cols-2 md:py-12 lg:gap-16">
        <section className="space-y-6">
          <p className="eyebrow flex items-center gap-2">
            <Icon name={canSignIn ? "coach" : "today"} />
            {canSignIn
              ? "Personal planning with AI Coach"
              : "Your daily planner"}
          </p>
          <h1 className="text-[clamp(2.8rem,5.5vw,4.9rem)] leading-[1.04] font-semibold tracking-[-.065em]">
            Turn your goals into{" "}
            <span className="text-primary">daily missions.</span>
          </h1>
          <p className="max-w-md text-lg leading-relaxed text-muted">
            {canSignIn
              ? "Describe your goal, review your plan with AI Coach and add it to your calendar when you’re ready."
              : "Pick one thing to do today. Add a task, check it off and see your progress as you go."}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {canSignIn && (
              <Button asChild className="h-12 px-6">
                <Link href="/workspace/coach">
                  Plan with Coach <Icon name="arrow" />
                </Link>
              </Button>
            )}
            <Button
              asChild
              variant={canSignIn ? "outline" : "default"}
              className="h-12 px-6"
            >
              <Link href="/guest">
                Start planning <Icon name="arrow" />
              </Link>
            </Button>
            {!canSignIn && (
              <span className="text-sm text-muted">No account needed</span>
            )}
          </div>
          {canSignIn && (
            <p className="text-sm text-muted">
              Try tasks as a guest or sign in to save your full plan.
            </p>
          )}
        </section>
        <section
          aria-label="Example day"
          className="overflow-hidden rounded-[2rem] border border-line bg-surface shadow-[0_24px_70px_-28px_#18594949]"
        >
          <div className="relative h-48 bg-[#e3f4e8] text-[#123e34] sm:h-56">
            <Landscape />
            <div className="absolute inset-0 bg-linear-to-r from-[#e3f4e8] via-transparent to-transparent" />
            <div className="relative p-7">
              <p className="text-xs font-bold tracking-widest uppercase">
                Example day
              </p>
              <h2 className="mt-2 text-3xl font-semibold">First 5K</h2>
            </div>
          </div>
          <div className="space-y-4 p-6 sm:p-8">
            <div className="flex justify-between">
              <h3 className="font-semibold">Today’s timeline</h3>
              <span className="text-sm text-muted">40 min</span>
            </div>
            {["Warm up", "Easy run", "Cool down and stretch"].map((t, i) => (
              <div
                key={t}
                className="flex items-center gap-3 text-sm sm:text-base"
              >
                <span className="text-muted tabular-nums">
                  {["07:00", "07:10", "07:35"][i]}
                </span>
                <div className="flex flex-1 items-center gap-2 rounded-xl bg-background p-3">
                  <span className="text-primary">
                    <Icon
                      name={i === 0 ? "tasks" : i === 1 ? "timer" : "today"}
                    />
                  </span>
                  {t}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-5 text-sm text-muted">
        <span>LevelUp · Beta</span>
        <ThemePicker />
        <a className="underline" href="/api/health">
          Check service health
        </a>
      </footer>
    </main>
  );
}
