"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { REFRESH_TOKEN_KEY } from "@/lib/session-key";

// "Sign in" for visitors, "Dashboard" when this browser holds a session. The session lives in
// localStorage, so the server cannot know it: the first render is always "Sign in" and the swap
// happens after mount. A stale token still lands on /dashboard, which sends the person to /login.
export function AccountLink({ signIn, dashboard, className }: { signIn: string; dashboard: string; className?: string }) {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    try {
      setSignedIn(Boolean(localStorage.getItem(REFRESH_TOKEN_KEY)));
    } catch {
      // storage blocked: keep "Sign in"
    }
  }, []);

  return (
    <Link href={signedIn ? "/dashboard" : "/login"} className={className}>
      {signedIn ? dashboard : signIn}
    </Link>
  );
}
