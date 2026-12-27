import { z } from "zod";

// Netlify exposes these read-only site identifiers in builds and Functions.
export function isNetlify(env: NodeJS.ProcessEnv) {
  return Boolean(env.SITE_ID && env.SITE_NAME);
}

const neonPool = z
  .url({ protocol: /^postgres(?:ql)?$/ })
  .transform((raw, ctx) => {
    const url = new URL(raw);
    const ssl = url.searchParams.get("sslmode");
    if (
      !/^ep-[a-z0-9-]+-pooler\.[a-z0-9.-]+\.neon\.tech$/.test(url.hostname) ||
      !url.username ||
      !url.password ||
      (url.port && url.port !== "5432") ||
      !/^\/[a-zA-Z0-9_-]+$/.test(url.pathname) ||
      url.hash ||
      (ssl !== "require" && ssl !== "verify-full") ||
      [...url.searchParams.keys()].some(
        (key) => key !== "sslmode" && key !== "channel_binding",
      )
    ) {
      ctx.addIssue({ code: "custom", message: "Use a pooled Neon TLS URL" });
      return z.NEVER;
    }
    url.searchParams.set("sslmode", "verify-full");
    return url.href;
  });

export const serverEnvSchema = z
  .object({
    DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }).refine((value) => {
      const origin = URL.parse(value);
      return (
        !!origin &&
        !origin.username &&
        !origin.password &&
        origin.pathname === "/" &&
        !origin.search &&
        !origin.hash &&
        (origin.protocol === "https:" ||
          ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname))
      );
    }, "Use a plain HTTPS origin or a local loopback origin"),
    GOOGLE_CLIENT_ID: z.string().trim().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().trim().min(1).optional(),
  })
  .refine(
    (env) =>
      Boolean(env.GOOGLE_CLIENT_ID) === Boolean(env.GOOGLE_CLIENT_SECRET),
    {
      path: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
      message: "Configure both Google OAuth credentials together",
    },
  );

const netlifySchema = serverEnvSchema.safeExtend({
  DATABASE_URL: neonPool,
  BETTER_AUTH_URL: serverEnvSchema.shape.BETTER_AUTH_URL.refine((value) =>
    value.startsWith("https://"),
  ),
});

export function parseServerEnv(env: NodeJS.ProcessEnv) {
  if (!isNetlify(env)) return serverEnvSchema.safeParse(env);
  // Use the host's canonical address, never an incoming Host header.
  return netlifySchema.safeParse({ ...env, BETTER_AUTH_URL: env.URL });
}
