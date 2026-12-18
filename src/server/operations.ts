import "server-only";

// Never serialize arbitrary exceptions, user input, URLs or headers.
export function reportFailure(
  event:
    | "unhandled_request"
    | "database_readiness"
    | "account_settings"
    | "account_privacy"
    | "account_export"
    | "google_sign_in",
) {
  const incident = crypto.randomUUID();
  console.error(
    JSON.stringify({
      severity: "error",
      time: new Date().toISOString(),
      event,
      incident,
    }),
  );
  return incident;
}
