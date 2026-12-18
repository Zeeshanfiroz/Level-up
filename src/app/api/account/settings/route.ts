import { NextResponse } from "next/server";
import { readSmallJson } from "@/server/small-json";
import { settingsSchema } from "@/features/account/settings";
import { readSettings, saveSettings } from "@/server/account-settings";
import { getAuth } from "@/server/auth";
import { getDatabase } from "@/server/db";
import { getServerEnv } from "@/server/env";
import { reportFailure } from "@/server/operations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function GET(request: Request) {
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session) return reply({ error: "UNAUTHENTICATED" }, 401);
    return reply(await readSettings(getDatabase(), session.user.id));
  } catch {
    return reply(
      {
        error: "SERVICE_UNAVAILABLE",
        incident: reportFailure("account_settings"),
      },
      503,
    );
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session) return reply({ error: "UNAUTHENTICATED" }, 401);
    const origin = new URL(getServerEnv().BETTER_AUTH_URL).origin;
    if (request.headers.get("origin") !== origin) {
      return reply({ error: "FORBIDDEN_ORIGIN" }, 403);
    }
    const mediaType = request.headers.get("content-type")?.split(";")[0];
    if (mediaType?.trim().toLowerCase() !== "application/json") {
      return reply({ error: "UNSUPPORTED_MEDIA_TYPE" }, 415);
    }
    const parsed = settingsSchema.safeParse(
      await readSmallJson(request).catch(() => null),
    );
    if (!parsed?.success) {
      return reply({ error: "INVALID_SETTINGS" }, 400);
    }
    const settings = await saveSettings(
      getDatabase(),
      session.user.id,
      parsed.data,
    );
    return reply(settings);
  } catch {
    return reply(
      {
        error: "SERVICE_UNAVAILABLE",
        incident: reportFailure("account_settings"),
      },
      503,
    );
  }
}
