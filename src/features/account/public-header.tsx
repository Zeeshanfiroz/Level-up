import Link from "next/link";
import { Brand, Icon } from "@/components/ui/identity";
import { Button } from "@/components/ui/button";
import { currentSession } from "@/server/session";

export async function PublicHeader({ guest = false }: { guest?: boolean }) {
  const session = await currentSession();
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-4">
      {guest ? (
        <Link href="/">
          <Brand />
        </Link>
      ) : (
        <Brand />
      )}
      <nav aria-label="Workspace" className="flex items-center gap-3 sm:gap-6">
        {!guest && (
          <Link
            href="/guest"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
          >
            <span>
              Try guest<span className="max-sm:sr-only"> workspace</span>
            </span>
          </Link>
        )}
        <Button
          asChild
          className="h-11 px-3 max-[360px]:[&_svg]:hidden sm:px-5"
        >
          <Link href={session ? "/workspace" : "/sign-in"}>
            <Icon name="person" size={18} />
            {session ? "Workspace" : "Sign in"}
          </Link>
        </Button>
      </nav>
    </header>
  );
}
