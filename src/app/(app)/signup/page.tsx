"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { StateButton } from "@/components/ui/state-button";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthField, AuthLead, AuthLink, AuthTitle } from "@/components/auth/auth-parts";

// NOT in the Figma file. The design has no self-service sign-up ("Ask your admin for an invite"), but the
// backend still creates an organization through POST /auth/signup and someone has to create the first one.
// The form is kept here, off the sign-in screen, in the same layout. Not linked from anywhere.
export default function SignupPage() {
  const { status, signup } = useAuth();
  const router = useRouter();
  const [orgName, setOrgName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") router.replace("/dashboard");
  }, [status, router]);

  const create = useCallback(async () => {
    setError(null);
    try {
      await signup({ orgName, name, email, password });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      throw err;
    }
  }, [orgName, name, email, password, signup]);
  const action = useFeedbackAction(create);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void action.run();
  }

  return (
    <AuthLayout pitch="short">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <AuthTitle>Create your organization</AuthTitle>
        <AuthLead>Set up Schultask for your team. You become its first admin.</AuthLead>
        <AuthField label="Organization name" value={orgName} onChange={(e) => setOrgName(e.target.value)} required />
        <AuthField label="Your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
        <AuthField label="Work email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <AuthField
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          error={error}
          required
        />
        <StateButton
          type="submit"
          state={action.state}
          labels={{ idle: "Create organization", loading: "Creating…", success: "Created" }}
          className="w-full"
        />
        <AuthLink href="/login" strong>
          Back to sign in
        </AuthLink>
      </form>
    </AuthLayout>
  );
}
