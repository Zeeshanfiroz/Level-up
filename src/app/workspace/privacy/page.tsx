import { redirect } from "next/navigation";
import { currentSession } from "@/server/session";
import { sessionMarker, isRecent } from "@/server/account-privacy";
import { PrivacyControls } from "@/features/account/privacy-controls";

export const metadata = { title: "Data and privacy · LevelUp" };

export default async function PrivacyPage() {
  const current = await currentSession();
  if (!current) redirect("/sign-in");
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      <h1 className="text-3xl font-semibold">Data and privacy</h1>
      <p className="wrap-anywhere">
        Your LevelUp account is signed in as{" "}
        <strong>{current.user.email}</strong>.
      </p>
      <p>
        For your protection, these actions are available for five minutes after
        sign-in. To renew access, sign out and sign back in with Google.
      </p>
      <PrivacyControls
        marker={sessionMarker(current.session.id)}
        recent={isRecent(current.session.createdAt, new Date())}
      />
    </main>
  );
}
