"use client";

import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ApiError, apiRequest } from "@/lib/api";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthLink, AuthNote } from "@/components/auth/auth-parts";
import type { AuthTokens } from "@/types/shared";

// The page behind the emailed sign-in link. A link works once, so the token is spent on the first
// request: the ref keeps React's dev double-run of the effect from spending it twice, and the status
// check keeps it from racing the app's own session restore.
export default function MagicLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { startSession, status } = useAuth();
  const router = useRouter();
  const started = useRef(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    // Wait for the app to finish restoring any earlier session. Otherwise that restore can land after
    // this one and put the previous person back.
    if (status === "loading" || started.current) return;
    started.current = true;
    apiRequest<AuthTokens>("/auth/magic-link/verify", { method: "POST", body: { token } })
      .then(async (tokens) => {
        await startSession(tokens);
        router.replace("/dashboard");
      })
      .catch((err) => setProblem(err instanceof ApiError && err.status < 500 ? err.message : "Something went wrong. Try again in a minute."));
  }, [token, status, startSession, router]);

  if (!problem) {
    return (
      <AuthLayout pitch="short">
        <h1 className="sr-only">Signing you in</h1>
        <div className="h-9 w-72 skeleton rounded" role="status" aria-label="Signing you in" />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout pitch="short">
      <h1 className="sr-only">Link not available</h1>
      <AuthNote tone="warning">{problem}</AuthNote>
      <AuthLink href="/login" strong>
        Back to sign in
      </AuthLink>
    </AuthLayout>
  );
}
