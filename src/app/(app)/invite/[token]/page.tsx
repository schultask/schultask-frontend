"use client";

import { use, useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ApiError, apiRequest } from "@/lib/api";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { MIN_PASSWORD_LENGTH, passwordProblem, usePasswordCheck } from "@/lib/use-password-check";
import { StateButton } from "@/components/ui/state-button";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthCheckbox, AuthField, AuthNote, AuthTitle, AuthLead } from "@/components/auth/auth-parts";
import type { AcceptInviteRequest, InvitePreview } from "@/types/proposed";
import type { AuthTokens } from "@/types/shared";

// Figma "Auth · Accept invite" (82:883). The token is checked first: valid shows the form,
// expired / used / unknown all show the same expired note (no way to guess a valid token).
type Load = { kind: "loading" } | { kind: "ready"; invite: InvitePreview } | { kind: "gone"; message: string } | { kind: "error" };

export default function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { startSession } = useAuth();
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { check } = usePasswordCheck(password);

  useEffect(() => {
    let current = true;
    apiRequest<InvitePreview>(`/invites/${encodeURIComponent(token)}`)
      .then((invite) => current && setLoad({ kind: "ready", invite }))
      .catch((err) => {
        if (!current) return;
        setLoad(err instanceof ApiError && err.status < 500 ? { kind: "gone", message: err.message } : { kind: "error" });
      });
    return () => {
      current = false;
    };
  }, [token]);

  const join = useCallback(async () => {
    const body: AcceptInviteRequest = { name, password, acceptedPrivacyNotice: true };
    const tokens = await apiRequest<AuthTokens>(`/invites/${encodeURIComponent(token)}/accept`, { method: "POST", body });
    await startSession(tokens);
    // Admins will land on the first-run screen at /admin (phase 25); learners on the dashboard.
    router.replace("/dashboard");
  }, [name, password, token, startSession, router]);
  const action = useFeedbackAction(join, { successMs: 5000 });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Weak passwords are an inline message and the button stays idle (spec); nothing is sent.
    if (password.length < MIN_PASSWORD_LENGTH || (check && !check.ok)) {
      setProblem(passwordProblem(check?.reason ?? "too_short"));
      return;
    }
    setProblem(null);
    void action.run();
  }

  if (load.kind === "loading") {
    return (
      <AuthLayout pitch="full">
        <div className="h-6 w-32 skeleton rounded-full" />
        <div className="h-9 w-72 skeleton rounded" />
        <div className="h-16 w-full skeleton rounded" />
        <div className="h-11 w-full skeleton rounded" />
        <div className="h-11 w-full skeleton rounded" />
      </AuthLayout>
    );
  }

  if (load.kind !== "ready") {
    return (
      <AuthLayout pitch="full">
        <h1 className="sr-only">Invite not available</h1>
        <AuthNote tone="warning">
          {load.kind === "gone" ? load.message : "Something went wrong. Try again in a minute."}
        </AuthNote>
      </AuthLayout>
    );
  }

  const { invite } = load;
  const shownProblem = problem ?? (check && !check.ok ? passwordProblem(check.reason) : null);
  return (
    <AuthLayout pitch="full">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <span className="w-fit rounded-full bg-primary-tint px-3 py-1.5 text-xs font-semibold text-primary">
          {invite.company.name}
        </span>
        <AuthTitle>{invite.inviter.name} invited you</AuthTitle>
        <AuthLead>
          You are joining as {/^[aeiou]/i.test(invite.role) ? "an" : "a"} {invite.role}. Your admin can see your course progress, nothing else.
        </AuthLead>
        <AuthField label="Email" type="email" value={invite.email} readOnly hint="From the invite. You cannot change it here." />
        <AuthField
          label="Your name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <AuthField
          label="Choose a password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setProblem(null);
          }}
          error={shownProblem && password.length >= MIN_PASSWORD_LENGTH ? shownProblem : problem}
          hint={`At least ${MIN_PASSWORD_LENGTH} characters. A passphrase works well.`}
          required
        />
        <AuthCheckbox
          label="I have read the privacy notice"
          checked={privacy}
          onChange={(e) => setPrivacy(e.target.checked)}
          required
        />
        <StateButton
          type="submit"
          state={action.state}
          labels={{ idle: "Join and start learning", loading: "Joining…", success: "Joined" }}
          className="w-full"
        />
      </form>
    </AuthLayout>
  );
}
