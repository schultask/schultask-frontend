"use client";

import { use, useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ApiError, apiRequest } from "@/lib/api";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { MIN_PASSWORD_LENGTH, passwordProblem, usePasswordCheck } from "@/lib/use-password-check";
import { StateButton } from "@/components/ui/state-button";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthField, AuthLead, AuthLink, AuthNote, AuthTitle } from "@/components/auth/auth-parts";
import type { ResetPasswordRequest, ResetTokenStatus } from "@/types/proposed";
import type { AuthTokens } from "@/types/shared";

// Figma "Auth · New password" (87:940) and its states (87:971). A link works once for 30 minutes;
// opening it again shows the expired note instead of the form.
type Load = "loading" | "ready" | { gone: string } | "error";

export default function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { startSession } = useAuth();
  const router = useRouter();
  const [load, setLoad] = useState<Load>("loading");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [mismatch, setMismatch] = useState(false);
  const { check } = usePasswordCheck(password);

  useEffect(() => {
    let current = true;
    apiRequest<ResetTokenStatus>(`/auth/reset/${encodeURIComponent(token)}`)
      .then(() => current && setLoad("ready"))
      .catch((err) => {
        if (!current) return;
        setLoad(err instanceof ApiError && err.status < 500 ? { gone: err.message } : "error");
      });
    return () => {
      current = false;
    };
  }, [token]);

  const save = useCallback(async () => {
    const body: ResetPasswordRequest = { token, password };
    const tokens = await apiRequest<AuthTokens>("/auth/reset", { method: "POST", body });
    await startSession(tokens); // signs in here; the server signs out every other device
    router.replace("/dashboard"); // admins → /admin once that page exists (phase 25)
  }, [token, password, startSession, router]);
  const action = useFeedbackAction(save, { successMs: 5000 });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH || (check && !check.ok)) {
      setProblem(passwordProblem(check?.reason ?? "too_short"));
      return;
    }
    if (password !== repeat) {
      setMismatch(true);
      return;
    }
    void action.run();
  }

  if (load === "loading") {
    return (
      <AuthLayout pitch="short">
        <div className="h-9 w-72 skeleton rounded" />
        <div className="h-11 w-full skeleton rounded" />
        <div className="h-11 w-full skeleton rounded" />
      </AuthLayout>
    );
  }

  if (load !== "ready") {
    return (
      <AuthLayout pitch="short">
        <h1 className="sr-only">Link not available</h1>
        <AuthNote tone="warning">
          {typeof load === "object" ? load.gone : "Something went wrong. Try again in a minute."}
        </AuthNote>
        <AuthLink href="/forgot-password" strong>
          Request a new link
        </AuthLink>
      </AuthLayout>
    );
  }

  const shownProblem = problem ?? (check && !check.ok ? passwordProblem(check.reason) : null);
  return (
    <AuthLayout pitch="short">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <AuthTitle>Choose a new password</AuthTitle>
        <AuthLead>At least {MIN_PASSWORD_LENGTH} characters. A passphrase works well.</AuthLead>
        <AuthField
          label="New password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setProblem(null);
          }}
          error={password.length >= MIN_PASSWORD_LENGTH || problem ? shownProblem : null}
          hint={check?.ok ? "Strong. Not found in known data breaches." : undefined}
          required
        />
        <AuthField
          label="Repeat password"
          type="password"
          autoComplete="new-password"
          value={repeat}
          onChange={(e) => {
            setRepeat(e.target.value);
            setMismatch(false);
          }}
          error={mismatch ? "The two passwords do not match." : null}
          required
        />
        <StateButton
          type="submit"
          state={action.state}
          labels={{ idle: "Save and sign in", loading: "Saving…", success: "Done" }}
          className="w-full"
        />
      </form>
    </AuthLayout>
  );
}
