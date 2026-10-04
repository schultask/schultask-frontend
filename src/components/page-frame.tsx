"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { cn } from "@/lib/utils";

// Every sidebar page lives in one frame, so its skeleton, its content and its error state share the same
// edges and the page does not jump when one replaces the other. The width follows the role because a
// role only ever sees one set of tabs: admins and managers get the wide frame, learners the narrow one.
export function PageFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <div className={cn("mx-auto flex w-full flex-col gap-7 p-4 sm:p-8", isManagerOrAdmin(user) ? "max-w-336" : "max-w-296", className)}>
      {children}
    </div>
  );
}

const FADE_MS = 280;

// Shows `skeleton` until `ready`, then fades the real content in while the skeleton fades out on top of it
// (absolutely placed, so it takes no space and cannot push the content). Opacity only, so nothing moves.
// Give the skeleton the same outer dimensions as the content and the swap is invisible except for the fade.
export function Reveal({ ready, skeleton, children, className }: { ready: boolean; skeleton: React.ReactNode; children: React.ReactNode; className?: string }) {
  const [wasReady, setWasReady] = useState(ready);
  const [leaving, setLeaving] = useState(false);
  // Adjusting state during render makes the overlay appear in the very commit that shows the content.
  if (ready !== wasReady) {
    setWasReady(ready);
    setLeaving(ready);
  }
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(false), FADE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  return (
    <div className="relative">
      {ready ? (
        <div className={cn("reveal-in", className)}>{children}</div>
      ) : (
        <div aria-busy="true" aria-live="polite" className={className}>
          {skeleton}
        </div>
      )}
      {leaving && (
        <div aria-hidden className={cn("reveal-out pointer-events-none absolute inset-x-0 top-0", className)}>
          {skeleton}
        </div>
      )}
    </div>
  );
}
