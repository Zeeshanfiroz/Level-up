import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LocalAuthForm } from "@/features/account/local-auth-form";
import { getAuth } from "@/server/auth";
import { getServerEnv } from "@/server/env";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const env = getServerEnv();
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (session) redirect("/account");

  return (
    <main className="mx-auto max-w-lg space-y-6 px-6 py-12">
      <Link href="/" className="text-xl font-bold">
        LevelUp
      </Link>
      <h1 className="text-3xl font-semibold">Account access</h1>
      {env.LEVELUP_LOCAL_AUTH === "true" ? (
        <LocalAuthForm />
      ) : (
        <p className="rounded-lg border border-line p-4">
          Account registration is not publicly available yet.
        </p>
      )}
      <Link href="/guest" className="text-primary underline">
        Continue as guest
      </Link>
    </main>
  );
}
