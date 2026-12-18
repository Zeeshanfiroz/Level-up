"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/server/auth";
import { reportFailure } from "@/server/operations";

export async function startGoogleSignIn() {
  const requestHeaders = await headers();
  const result = await getAuth()
    .api.signInSocial({
      headers: requestHeaders,
      body: {
        provider: "google",
        callbackURL: "/workspace",
        errorCallbackURL: "/sign-in?retry=1",
        disableRedirect: true,
      },
    })
    .catch(() => {
      reportFailure("google_sign_in");
      return null;
    });
  redirect(result?.url || "/sign-in?retry=1");
}

export async function signOut() {
  await getAuth().api.signOut({ headers: await headers() });
  redirect("/");
}
