import { getAuth } from "@/server/auth";

export const runtime = "nodejs";

export function GET(request: Request) {
  const path = new URL(request.url).pathname;
  if (
    path !== "/api/auth/get-session" &&
    path !== "/api/auth/callback/google" &&
    path !== "/api/auth/error"
  )
    return new Response(null, { status: 404 });
  return getAuth().handler(request);
}

export function POST(request: Request) {
  const path = new URL(request.url).pathname;
  if (path !== "/api/auth/sign-out" && path !== "/api/auth/sign-in/social")
    return new Response(null, { status: 404 });
  return getAuth().handler(request);
}
