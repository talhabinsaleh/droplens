"use client";

import { useSyncExternalStore } from "react";

const read = () => new URLSearchParams(window.location.search).get("error");

export function SignInError() {
  const error = useSyncExternalStore(() => () => {}, read, () => null);
  if (!error) return null;
  return <p className="mt-6 rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-200">{error}</p>;
}
