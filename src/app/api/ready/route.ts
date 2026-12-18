import { databaseReady } from "@/server/readiness";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await databaseReady();
  return Response.json(result, {
    status: result.status === "ready" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
