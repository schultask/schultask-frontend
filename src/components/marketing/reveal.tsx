"use client";

import { cn } from "@/lib/utils";
import { CONTAINER } from "./section-head";
import { useInView } from "./mockups/mock-stage";

// Section wrapper for the stagger scroll reveal. Children marked `className="rv"` with a
// `style={d(i)}` index fade up one after another the first time the section scrolls into view
// (CSS in globals.css). With `container` it also takes the page's content-column classes.
export function Reveal({ container, className, children }: { container?: boolean; className?: string; children: React.ReactNode }) {
  const [ref, live] = useInView<HTMLDivElement>(true, 0.15);
  return (
    <div ref={ref} data-live={live ? "" : undefined} className={cn("rv-stage", container && CONTAINER, className)}>
      {children}
    </div>
  );
}
