"use client";
import { useSyncExternalStore } from "react";
function watch(fn: () => void) {
  window.addEventListener("online", fn);
  window.addEventListener("offline", fn);
  return () => {
    window.removeEventListener("online", fn);
    window.removeEventListener("offline", fn);
  };
}
export function useOnline() {
  return useSyncExternalStore(
    watch,
    () => navigator.onLine,
    () => true,
  );
}
