export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading workspace"
      className="mx-auto max-w-4xl space-y-6 px-6 py-8"
    >
      <p className="font-medium text-muted" role="status">
        Loading workspace…
      </p>
      <div aria-hidden="true" className="space-y-4 motion-safe:animate-pulse">
        <div className="h-8 w-2/3 rounded-lg bg-line" />
        <div className="h-32 rounded-xl bg-line" />
        <div className="h-20 rounded-xl bg-line" />
      </div>
    </main>
  );
}
