import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";
import { cache } from "react";
import { getDatabase } from "./db";
import { readSettings } from "./account-settings";

export const currentSession = cache(async function currentSession() {
  return getAuth().api.getSession({ headers: await headers() });
});

export async function requireUser() {
  const session = await currentSession();
  if (!session) redirect("/sign-in");
  return session.user;
}

export const workspaceSettings = cache(async function workspaceSettings() {
  const user = await requireUser();
  return readSettings(getDatabase(), user.id);
});
