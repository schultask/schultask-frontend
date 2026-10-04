"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { REFRESH_TOKEN_KEY } from "@/lib/session-key";

// Signed-in people go straight to their dashboard. The session lives in the browser (a refresh token
// in localStorage), so the server cannot see it and middleware cannot do this redirect. A stale
// token is fine: /dashboard checks it and sends the person on to /login.
export function SignedInRedirect() {
  const router = useRouter();

  useEffect(() => {
    try {
      if (localStorage.getItem(REFRESH_TOKEN_KEY)) router.replace("/dashboard");
    } catch {
      // storage blocked: show the landing page
    }
  }, [router]);

  return null;
}
