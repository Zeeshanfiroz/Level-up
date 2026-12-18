import type { Instrumentation } from "next";
import { reportFailure } from "@/server/operations";

export const onRequestError: Instrumentation.onRequestError = () => {
  reportFailure("unhandled_request");
};
