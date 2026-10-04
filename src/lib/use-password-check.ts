"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import type { PasswordCheckResponse } from "@/types/proposed";

export const MIN_PASSWORD_LENGTH = 10;

const PROBLEM: Record<NonNullable<PasswordCheckResponse["reason"]>, string> = {
  too_short: `At least ${MIN_PASSWORD_LENGTH} characters.`,
  too_common: "Too common. Try a longer phrase.",
  breached: "Found in known data breaches. Choose another.",
};
export const passwordProblem = (reason: PasswordCheckResponse["reason"]) => (reason ? PROBLEM[reason] : null);

// Live strength check (length + breached-password list, no composition rules).
// Runs 300 ms after the last keystroke and only for passwords long enough to be
// worth sending; the answer for an older keystroke is discarded.
export function usePasswordCheck(password: string) {
  const [result, setResult] = useState<{ password: string; check: PasswordCheckResponse } | null>(null);

  useEffect(() => {
    if (password.length < MIN_PASSWORD_LENGTH) return;
    let current = true;
    const id = setTimeout(() => {
      apiRequest<PasswordCheckResponse>("/auth/password-check", { method: "POST", body: { password } })
        .then((check) => current && setResult({ password, check }))
        .catch(() => current && setResult(null)); // the server re-checks on submit; no blocking here
    }, 300);
    return () => {
      current = false;
      clearTimeout(id);
    };
  }, [password]);

  if (password.length > 0 && password.length < MIN_PASSWORD_LENGTH) {
    return { check: { ok: false, reason: "too_short" } as PasswordCheckResponse, settled: true };
  }
  const settled = result?.password === password;
  return { check: settled ? result.check : null, settled };
}
