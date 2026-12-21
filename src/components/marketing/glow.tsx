"use client";

import { cn } from "@/lib/utils";
import { useInView } from "./mockups/mock-stage";

// Soft grainy colour in two opposite corners of a section, as in the pitch deck. Each section picks which pair, so
// the page changes direction as you scroll. The colour drifts slowly, and only while the section is on screen.
// Put it as the first child of a section that has `relative isolate overflow-hidden`.
export type Corners = "tr-bl" | "tl-br";

// Blobs bleed off the sides of the page and stay inside the section vertically, so they never end in a hard line
// where one section meets the next.
const PLACE: Record<Corners, [string, string]> = {
  "tr-bl": ["top-[4%] right-0 translate-x-1/3", "bottom-[4%] left-0 -translate-x-1/3"],
  "tl-br": ["top-[4%] left-0 -translate-x-1/3", "bottom-[4%] right-0 translate-x-1/3"],
};

export function Glow({ corners, className }: { corners: Corners; className?: string }) {
  const [ref, live] = useInView<HTMLDivElement>(false, 0);
  const [first, second] = PLACE[corners];
  return (
    <div ref={ref} aria-hidden data-live={live ? "" : undefined} className={cn("pointer-events-none absolute inset-0 -z-10", className)}>
      <span className={cn("glow-blob glow-warm", first)} />
      <span className={cn("glow-blob glow-cool", second)} />
    </div>
  );
}
