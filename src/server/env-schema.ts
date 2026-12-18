import { z } from "zod";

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
