import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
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
    <main className="mx-auto max-w-xl space-y-6 px-6 py-12">
      <Link className="font-bold text-primary" href="/">
        LevelUp
      </Link>
      <h1 className="text-3xl font-semibold">Sign in to your workspace</h1>
      {enabled ? (
        <>
          <p className="text-muted">
            Use your Google account to access your private workspace.
          </p>
          {retry && (
            <p role="alert">
              Sign-in did not finish. Try again when you’re ready.
            </p>
          )}
          <form action={startGoogleSignIn}>
            <Button type="submit">Continue with Google</Button>
          </form>
        </>
      ) : (
        <p>
          Google sign-in is unavailable on this installation. You can explore
          daily missions in a guest workspace.
        </p>
      )}
      <Link className="block text-primary underline" href="/guest">
        Continue as a guest
      </Link>
    </main>
  );
}
