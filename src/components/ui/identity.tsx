const paths = {
  person:
    "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v1",
  today:
    "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
  planner:
    "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4M8 15h3",
  coach: "M10 4Q11 12 18 13Q11 14 10 22Q9 14 2 13Q9 12 10 4ZM19 2v6m-3-3h6",
  progress: "M4 20V10m8 10V4m8 16v-7",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  timer: "M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M9 2h6m-3 0v4m0 8 3-3m3-3 2-2",
  tasks: "M4 12l5 5L20 6",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  goals: "M21 12a9 9 0 1 1-9-9m4 9a4 4 0 1 1-4-4m0 4 9-9m-4 0h4v4",
};
export function Icon({
  name,
  size = 20,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Brand() {
  return (
    <span className="inline-flex items-center gap-2 text-[1.35rem] font-bold tracking-[-.055em]">
      <svg width="33" height="33" viewBox="0 0 36 36" aria-hidden="true">
        <rect width="36" height="36" rx="11" fill="#145747" />
        <path fill="#cafa8c" d="M6 25 17 8h6L12 25zm10 0 9-14 4 6-5 8z" />
      </svg>
      LevelUp
    </span>
  );
}

export function Landscape() {
  return (
    <svg
      viewBox="0 0 580 256"
      preserveAspectRatio="xMaxYMax slice"
      className="pointer-events-none absolute right-0 bottom-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#dbf3e3" />
          <stop offset=".75" stopColor="#f7efcc" />
          <stop offset="1" stopColor="#f2c78b" />
        </linearGradient>
        <linearGradient id="haze">
          <stop stopColor="#e3f4e8" />
          <stop offset=".55" stopColor="#e3f4e8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0h580v256H0z" />
      <circle cx="445" cy="103" r="53" fill="#ffb268" />
      <path
        d="M100 207 245 126 280 140 335 110 354 115 399 80 414 90 419 87 491 142 520 128 580 145V256H0Z"
        fill="#98c6ad"
      />
      <path
        d="m355 115 44-35-8 18 9-5 13 13-3-12 23 16-14-23-5 3-15-10Z"
        fill="#fff8dc"
      />
      <path
        d="M10 256Q154 185 225 191T370 164Q449 138 507 91L552 112 580 97V256Z"
        fill="#649f8a"
      />
      <path
        d="M91 256Q165 227 268 194T404 191Q492 215 580 137V256Z"
        fill="#377f6d"
      />
      <path d="M211 256Q315 217 405 214T580 176V256Z" fill="#185949" />
      <path d="M0 0h580v256H0z" fill="url(#haze)" />
      <path
        d="M347 55q7-2 10 4 3-7 10-7m10-17q5-1 8 3 1-5 7-6"
        fill="none"
        stroke="#346457"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <g fill="#11453c">
        {[490, 547, 562, 576, 524].map((x, i) => (
          <path
            key={x}
            transform={
              "translate(" +
              x +
              " " +
              (229 - i * 4) +
              ") scale(" +
              [0.55, 1, 1.4, 1.7, 0.7][i] +
              ")"
            }
            d="M-1 9v-20H-14l8-13h-6l8-14h-6L0-62l10 24H4l8 14H6l8 13H1V9Z"
          />
        ))}
      </g>
      <path d="M359 256Q481 196 580 206V256Z" fill="#11453c" />
    </svg>
  );
}
