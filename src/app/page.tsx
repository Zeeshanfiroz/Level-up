import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
        LevelUp
      </h1>
      <p className="max-w-prose text-lg leading-relaxed text-stone-600">
        Development environment. Product specification pending.
      </p>
      <div>
        <Button asChild>
          <a href="/api/health">Check service health</a>
        </Button>
      </div>
    </main>
  );
}
