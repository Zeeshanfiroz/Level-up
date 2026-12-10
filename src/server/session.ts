import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

export async function currentSession() {
  return getAuth().api.getSession({ headers: await headers() });
}

export async function requireUser() {
  const session = await currentSession();
  if (!session) redirect("/sign-in");
  return session.user;
}
