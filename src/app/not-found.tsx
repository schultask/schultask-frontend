"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Compass } from "lucide-react";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { SystemPage, SystemText, systemButtonClass } from "@/components/system-page";
import type { CompanySettings } from "@/types/proposed";

// Figma "System · 404 Not found" (87:1003). Also the answer for pages a person may not see
// (a learner opening /admin), so it never says whether something exists. Signed-out visitors get
// a "Sign in" link instead of "Back to dashboard". The URL is logged by the server, not the person.
function NotFoundContent() {
  const { status, authFetch } = useAuth();
  const [contactEmail, setContactEmail] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    let current = true;
    authFetch<CompanySettings>("/company")
      .then((company) => current && setContactEmail(company.contactEmail))
      .catch(() => {}); // no company contact available: the line is simply left out
    return () => {
      current = false;
    };
  }, [status, authFetch]);

  const signedOut = status === "unauthenticated";
  return (
    <SystemPage icon={<Compass className="size-10" strokeWidth={2} aria-hidden />} code="404" title="We cannot find that page">
      <SystemText>
        The link may be old, or the course was unpublished. Check the address or go back to your dashboard.
      </SystemText>
      <Link href={signedOut ? "/login" : "/dashboard"} className={systemButtonClass}>
        {signedOut ? "Sign in" : "Back to dashboard"}
      </Link>
      {contactEmail && (
        <p className="text-xs text-muted-foreground">Contact {contactEmail} if you think this is a mistake</p>
      )}
    </SystemPage>
  );
}

// The root not-found renders outside the (app) layout, so it brings its own session provider.
export default function NotFound() {
  return (
    <AuthProvider>
      <NotFoundContent />
    </AuthProvider>
  );
}
