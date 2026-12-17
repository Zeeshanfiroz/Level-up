import Link from "next/link";
export default function Unavailable() {
  return (
    <main className="mx-auto max-w-lg space-y-5 px-6 py-10">
      <h1 className="text-2xl font-semibold">Page unavailable</h1>
      <p>Check the link or return to your workspace to find your plan.</p>
      <Link className="text-primary underline" href="/workspace">
        Return to overview
      </Link>
    </main>
  );
}
