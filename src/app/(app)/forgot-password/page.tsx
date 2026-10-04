"use client";

import { useCallback, useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { useCountdown } from "@/lib/use-countdown";
import { StateButton } from "@/components/ui/state-button";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthField, AuthLead, AuthLink, AuthTitle } from "@/components/auth/auth-parts";
import type { ForgotPasswordResponse } from "@/types/proposed";

// Figma "Auth · Forgot password" (87:901) and "Check your email" (87:918). The answer is the same
// whether or not the address has an account, so the second step never confirms an account exists.
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const resend = useCountdown(0);

  const send = useCallback(async () => {
    const res = await apiRequest<ForgotPasswordResponse>("/auth/forgot", { method: "POST", body: { email } });
    setSentTo(email);
    resend.restart(res.resendAfterSeconds);
  }, [email, resend]);
  const action = useFeedbackAction(send, { successMs: 0 });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void action.run();
  }

  if (sentTo) {
    return (
      <AuthLayout pitch="short">
        <span className="flex w-fit rounded-xl bg-success-tint p-3.5 text-success">
          <Mail className="size-6" strokeWidth={1.75} aria-hidden />
        </span>
        <AuthTitle>Check your email</AuthTitle>
        <AuthLead>
          If an account exists for {sentTo}, a reset link is on its way. It works for 30 minutes.
        </AuthLead>
        <p className="text-xs text-muted-foreground">
          Did not get it? Check spam, or{" "}
          {resend.remaining > 0 ? (
            `send again in ${resend.remaining} s.`
          ) : (
            <button type="button" onClick={() => void action.run()} className="font-medium text-primary hover:underline">
              send it again
            </button>
          )}
        </p>
        <AuthLink href="/login" strong>
          Back to sign in
        </AuthLink>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout pitch="short">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <AuthTitle>Reset your password</AuthTitle>
        <AuthLead>Enter your work email. If an account exists, we send a link that works for 30 minutes.</AuthLead>
        <AuthField
          label="Work email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <StateButton
          type="submit"
          state={action.state}
          labels={{ idle: "Send reset link", loading: "Sending…", success: "Sent" }}
          className="w-full"
        />
        <AuthLink href="/login" strong>
          Back to sign in
        </AuthLink>
      </form>
    </AuthLayout>
  );
}
