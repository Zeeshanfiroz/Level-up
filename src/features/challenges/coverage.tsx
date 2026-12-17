export function TopicCoverage({
  values,
}: {
  values: { topic: string; solved: number; total: number }[];
}) {
  return (
    <section className="space-y-2 pb-3">
      <h2 className="text-xl font-semibold">DSA topic coverage</h2>
      <p className="text-sm text-muted">
        Solved problems out of logged problems. Each platform and title counts
        once, using its latest status in this period.
      </p>
      <ul>
        {values.slice(0, 50).map((v) => (
          <li key={v.topic} className="wrap-anywhere">
            {v.topic} · {v.solved}/{v.total} solved
          </li>
        ))}
      </ul>
      {values.length > 50 && <p>Showing the 50 most practiced topics.</p>}
    </section>
  );
}
