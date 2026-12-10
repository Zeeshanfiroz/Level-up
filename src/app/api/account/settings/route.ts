import { NextResponse } from "next/server";
import { settingsSchema } from "@/features/account/settings";
import { readSettings, saveSettings } from "@/server/account-settings";
import { getAuth } from "@/server/auth";
import { getDatabase } from "@/server/db";
import { getServerEnv } from "@/server/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 2048) {
        await reader.cancel();
        throw new Error("Body too large");
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
    const value: unknown = JSON.parse(text);
    return settingsSchema.safeParse(value);
  } finally {
    reader.releaseLock();
  }
}

export async function GET(request: Request) {
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session) return reply({ error: "UNAUTHENTICATED" }, 401);
    return reply(await readSettings(getDatabase(), session.user.id));
  } catch {
    return reply({ error: "SERVICE_UNAVAILABLE" }, 503);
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
    const parsed = await readBody(request).catch(() => null);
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
    return reply({ error: "SERVICE_UNAVAILABLE" }, 503);
  }
}
