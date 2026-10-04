"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type FeedbackState = "idle" | "loading" | "success" | "error";

// Drives a StateButton: idle → loading → success (back to idle after
// `successMs`) or error (stays until the next click, which retries). The
// design's rule is that the button itself carries the feedback — no toast —
// so the page only needs this one piece of state per action.
export function useFeedbackAction<A extends unknown[], R = unknown>(
  action: (...args: A) => Promise<R>,
  { successMs = 1800 }: { successMs?: number } = {},
) {
  const [state, setState] = useState<FeedbackState>("idle");
  const [error, setError] = useState<unknown>(null);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const reset = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setError(null);
    setState("idle");
  }, []);

  // Resolves to true on success, false on failure; the caller can chain
  // follow-up work (close a dialog after `successMs`, navigate, …) on it.
  const run = useCallback(
    async (...args: A): Promise<boolean> => {
      if (busy.current) return false; // clicks are ignored while loading
      busy.current = true;
      if (timer.current) clearTimeout(timer.current);
      setError(null);
      setState("loading");
      try {
        await action(...args);
        if (!mounted.current) return true;
        setState("success");
        timer.current = setTimeout(() => mounted.current && setState("idle"), successMs);
        return true;
      } catch (err) {
        if (mounted.current) {
          setError(err);
          setState("error");
        }
        return false;
      } finally {
        busy.current = false;
      }
    },
    [action, successMs],
  );

  return { state, error, run, reset };
}
