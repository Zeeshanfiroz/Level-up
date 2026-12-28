import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Brand, Icon, Landscape } from "@/components/ui/identity";
import { currentSession } from "@/server/session";
import { getServerEnv } from "@/server/env";
import { startGoogleSignIn } from "@/features/account/session-actions";

export const metadata = { title: "Sign in · LevelUp" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ retry?: string }>;
}) {
  if (await currentSession()) redirect("/workspace");
  const enabled = Boolean(getServerEnv().GOOGLE_CLIENT_ID);
  const { retry } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-6 px-4 py-8">
      <Link href="/" aria-label="LevelUp home">
        <Brand />
      </Link>
      <section className="w-full overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_18px_55px_-32px_#18594955]">
        <div aria-hidden="true" className="relative h-32 bg-[#e3f4e8] sm:h-40">
          <Landscape />
        </div>
        <div className="space-y-6 px-6 py-7 sm:p-9">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight">
              Sign in to LevelUp
            </h1>
            <p className="leading-relaxed text-muted">
              {enabled
                ? "Open your private workspace and keep your plans in sync across devices."
                : "Google sign-in isn’t set up yet. You can still plan your day as a guest."}
            </p>
          </div>
          {enabled && (
            <>
              {retry && (
                <p
                  role="alert"
                  className="rounded-xl bg-accent p-3 text-sm text-accent-foreground"
                >
                  Sign-in did not finish. Try again when you’re ready.
                </p>
              )}
              <form action={startGoogleSignIn}>
                <Button type="submit" className="h-12 w-full text-base">
                  Continue with Google <Icon name="arrow" />
                </Button>
              </form>
              <div className="flex items-center gap-3 text-sm text-muted">
                <span className="h-px flex-1 bg-line" />
                or
                <span className="h-px flex-1 bg-line" />
              </div>
            </>
          )}
          <div className="space-y-3">
            <Button
              asChild
              variant={enabled ? "outline" : "default"}
              className="h-12 w-full text-base"
            >
              <Link href="/guest">
                Continue as a guest <Icon name="arrow" />
              </Link>
            </Button>
            <p className="text-center text-sm text-muted">
              Guest tasks stay in this browser.
            </p>
          </div>
        </div>
      </section>
      <Link
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
        href="/"
      >
        <span className="rotate-180">
          <Icon name="arrow" size={16} />
        </span>
        Back to home
      </Link>
    </main>
  );
}
