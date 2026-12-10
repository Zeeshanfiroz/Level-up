import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AccountSettingsForm } from "@/features/account/settings-form";
import { readSettings } from "@/server/account-settings";
import { getAuth } from "@/server/auth";
import { getDatabase } from "@/server/db";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const settings = await readSettings(getDatabase(), session.user.id);

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-10">
      <Link href="/" className="text-xl font-bold">
        LevelUp
      </Link>
      <h1 className="text-3xl font-semibold">Account settings</h1>
      <p className="text-muted">Signed in as {session.user.name}</p>
      <AccountSettingsForm initial={settings} />
    </main>
  );
}
