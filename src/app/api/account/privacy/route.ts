import { getAuth } from "@/server/auth";
import { reportFailure } from "@/server/operations";
import { getDatabase } from "@/server/db";
import { getServerEnv } from "@/server/env";
import { readSmallJson } from "@/server/small-json";
import { exportWorkspace } from "@/server/account-export";
import {
  privacyCommand,
  sessionMarker,
  isRecent,
  allowPrivacyRequest,
} from "@/server/account-privacy";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };
function error(status: number, code: string) {
  return Response.json({ error: code }, { status, headers: noStore });
}

export async function POST(request: Request) {
  try {
    const origin = new URL(getServerEnv().BETTER_AUTH_URL).origin;
    if (request.headers.get("origin") !== origin)
      return error(403, "FORBIDDEN_ORIGIN");
    if (
      request.headers
        .get("content-type")
        ?.split(";")[0]
        ?.trim()
        .toLowerCase() !== "application/json"
    )
      return error(415, "JSON_REQUIRED");
    const auth = getAuth();
    const current = await auth.api.getSession({ headers: request.headers });
    if (!current) return error(401, "SIGN_IN_REQUIRED");
    const key = sessionMarker(current.session.id);
    if (!allowPrivacyRequest(key, Date.now())) return error(429, "TRY_LATER");
    const command = privacyCommand.safeParse(
      await readSmallJson(request).catch(() => null),
    );
    if (!command.success) return error(400, "CHECK_CONFIRMATION");
    if (command.data.marker !== key) return error(409, "SESSION_CHANGED");
    if (!isRecent(current.session.createdAt, new Date()))
      return error(403, "RECENT_SIGN_IN_REQUIRED");
    if (command.data.action === "export") {
      return new Response(exportWorkspace(getDatabase(), current.user.id), {
        headers: {
          ...noStore,
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="levelup-workspace.json"',
        },
      });
    }
    const result = await auth.api.deleteUser({
      headers: request.headers,
      body: {},
      asResponse: true,
    });
    if (!result.ok) return error(403, "RECENT_SIGN_IN_REQUIRED");
    const headers = new Headers(noStore);
    for (const cookie of result.headers.getSetCookie())
      headers.append("Set-Cookie", cookie);
    return Response.json({ deleted: true }, { headers });
  } catch {
    return Response.json(
      {
        error: "SERVICE_UNAVAILABLE",
        incident: reportFailure("account_privacy"),
      },
      { status: 503, headers: noStore },
    );
  }
}
