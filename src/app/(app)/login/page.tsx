"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { ApiError, apiRequest } from "@/lib/api";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { useCountdown } from "@/lib/use-countdown";
import { StateButton } from "@/components/ui/state-button";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthCheckbox, AuthField, AuthLead, AuthLinkButton, AuthNote, AuthTitle } from "@/components/auth/auth-parts";
import type { MagicLinkResponse } from "@/types/proposed";

// Figma "Auth · Sign in" (82:836) and its states (82:908). The same message is
// shown for a wrong password and an unknown email, so accounts cannot be probed.
function loginErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 429) return err.message;
    const left = err.details.attemptsLeft;
    if (err.status === 401 && left !== undefined) {
      return `Email or password is wrong. ${left} tries left before a 15 minute pause.`;
    }
    if (err.status === 401) return "Email or password is wrong.";
    return err.message;
  }
  return "Something went wrong. Try again.";
}

export default function LoginPage() {
  const { status, login } = useAuth();
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Session length (30 days vs browser session) is applied by the server in Track B (LoginRequest.keepSignedIn).
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [magic, setMagic] = useState<{ email: string; expiresInMinutes: number } | null>(null);
  const resend = useCountdown(0);

  // Admins will land on /admin once that page exists (phase 25).
  useEffect(() => {
    if (status === "authenticated") router.replace("/dashboard");
  }, [status, router]);

  const signIn = useCallback(async () => {
    setPasswordError(null);
    try {
      await login(email, password);
    } catch (err) {
      setPasswordError(loginErrorMessage(err));
      throw err;
    }
  }, [email, password, login]);
  const signInAction = useFeedbackAction(signIn);

  const sendLink = useCallback(async () => {
    const res = await apiRequest<MagicLinkResponse>("/auth/magic-link", { method: "POST", body: { email } });
    setMagic({ email, expiresInMinutes: res.expiresInMinutes });
    resend.restart(res.resendAfterSeconds);
  }, [email, resend]);
  const linkAction = useFeedbackAction(sendLink, { successMs: 0 });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void signInAction.run();
  }

  if (magic) {
    return (
      <AuthLayout pitch="full">
        <h1 className="sr-only">Check your email</h1>
        <AuthNote tone="success" icon={<Mail className="size-4.5 shrink-0" strokeWidth={1.75} aria-hidden />}>
          Link sent to {magic.email}. It works for {magic.expiresInMinutes} minutes.
        </AuthNote>
        <AuthLinkButton disabled={resend.remaining > 0} onClick={() => void linkAction.run()}>
          {resend.remaining > 0 ? `Send again in ${resend.remaining} s` : "Send again"}
        </AuthLinkButton>
        <AuthLinkButton strong onClick={() => setMagic(null)}>
          Back to sign in
        </AuthLinkButton>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout pitch="full">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <AuthTitle>Welcome back</AuthTitle>
        <AuthLead>Sign in to continue your courses.</AuthLead>
        <AuthField
          ref={emailRef}
          label="Work email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <AuthField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordError}
          required
        />
        <div className="flex items-start justify-between">
          <AuthCheckbox
            label="Keep me signed in on this device"
            checked={keepSignedIn}
            onChange={(e) => setKeepSignedIn(e.target.checked)}
          />
          <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <StateButton
          type="submit"
          state={signInAction.state}
          labels={{ idle: "Sign in", loading: "Signing in…", success: "Signed in" }}
          className="w-full"
        />
        <div className="flex items-center gap-3 text-xs text-muted-foreground" role="separator">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>
        <StateButton
          size="sm"
          state={linkAction.state}
          labels={{ idle: "Email me a sign-in link", loading: "Sending…", success: "Link sent" }}
          idleIcon={<Mail className="size-4" strokeWidth={1.75} aria-hidden />}
          className="h-10 w-full border-border bg-background text-[13px]"
          onClick={() => {
            // The button is never greyed out; an empty or invalid email is pointed out in the field instead.
            if (emailRef.current && !emailRef.current.reportValidity()) return;
            void linkAction.run();
          }}
        />
        <p className="text-xs text-muted-foreground">No account? Ask your admin for an invite.</p>
      </form>
    </AuthLayout>
  );
}
