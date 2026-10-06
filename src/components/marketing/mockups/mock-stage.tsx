"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { cn } from "@/lib/utils";

// True while the element is on screen. With `once`, it stays true after the first time.
export function useInView<T extends Element>(once: boolean, threshold = 0.25): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setLive(entry.isIntersecting);
        if (once && entry.isIntersecting) io.disconnect();
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once, threshold]);
  return [ref, live];
}

// Wraps a mockup. Screen readers get one description and skip the fake UI inside; the .mk-*
// entrance animations (globals.css) start when the mockup first scrolls into view.
export function MockStage({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  const [ref, live] = useInView<HTMLDivElement>(true);
  return (
    <div ref={ref} role="img" aria-label={label} data-live={live ? "" : undefined} className={cn("mk-stage", className)}>
      <div aria-hidden className="contents">
        {children}
      </div>
    </div>
  );
}
