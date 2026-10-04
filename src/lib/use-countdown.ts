"use client";

import { useCallback, useEffect, useState } from "react";

// Counts down whole seconds, for "Send again in 30 s". `restart(n)` begins a new run.
export function useCountdown(initialSeconds = 0) {
  const [remaining, setRemaining] = useState(initialSeconds);

  useEffect(() => {
    if (remaining <= 0) return;
    const id = setTimeout(() => setRemaining((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [remaining]);

  const restart = useCallback((seconds: number) => setRemaining(seconds), []);
  return { remaining, restart };
}
