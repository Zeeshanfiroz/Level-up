import { z } from "zod";

export const serverEnvSchema = z
  .object({
    DATABASE_URL: z.url({ protocol: /^postgres(?:ql)?$/ }),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    LEVELUP_LOCAL_AUTH: z.enum(["true", "false"]).default("false"),
  })
  .refine(
    (env) =>
      env.LEVELUP_LOCAL_AUTH === "false" ||
      new URL(env.BETTER_AUTH_URL).origin === "http://127.0.0.1:3000",
    {
      path: ["LEVELUP_LOCAL_AUTH"],
      message: "Local authentication requires the loopback development origin",
    },
  );
