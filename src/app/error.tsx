"use client";

import { useEffect, useMemo } from "react";
import { TriangleAlert } from "lucide-react";
import { SystemPage, SystemText, systemButtonClass } from "@/components/system-page";

// Figma "System · 500 Something went wrong" (87:1015). Shows a short error ID that support can find
// in the logs and never a stack trace (that stays in the console / server log). Quiz answers and edits
// save as you go, so the page can honestly say progress is kept. "Try again" re-renders the page once.
function formatErrorId(digest: string | undefined): string {
  const raw = (digest ?? Math.random().toString(16).slice(2)).replace(/[^a-z0-9]/gi, "").toUpperCase().padEnd(8, "0");
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const errorId = useMemo(() => formatErrorId(error.digest), [error.digest]);

  useEffect(() => {
    console.error(`[${errorId}]`, error);
  }, [error, errorId]);

  return (
    <SystemPage icon={<TriangleAlert className="size-10" strokeWidth={2} aria-hidden />} code="500" title="Something went wrong on our side">
      <SystemText>Your progress is saved. Try again in a minute. If it keeps happening, send us the error ID below.</SystemText>
      <button type="button" onClick={reset} className={systemButtonClass}>
        Try again
      </button>
      <p className="rounded-md bg-muted px-3 py-1.5 text-xs font-medium whitespace-pre text-muted-foreground">
        {`Error ID  ${errorId}`}
      </p>
    </SystemPage>
  );
}
