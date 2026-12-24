"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { d } from "./mockups/mock-ui";
import type { Content } from "./content";

// Desktop: one chore is open at a time. Hovering (or focusing, or tapping) another one closes the open
// description and opens that one, animating the row height with a CSS grid-rows transition. When the
// pointer leaves the list, the first chore opens again. Phones list
// all of them in full, so the collapsing rules only apply from md up.
export function ChoresList({ items }: { items: Content["chores"]["items"] }) {
  const [active, setActive] = useState(0);

  return (
    <ol className="flex flex-col border-b border-border" onMouseLeave={() => setActive(0)}>
      {items.map((c, i) => {
        const open = i === active;
        return (
          <li key={c.title} style={d(i + 2)} className="rv border-t border-border" onMouseEnter={() => setActive(i)}>
            <div className="flex gap-5 py-[18px] md:py-5">
              <span
                className={cn(
                  "w-7 shrink-0 pt-1 text-[13px] font-medium transition-colors duration-300",
                  open ? "text-muted-foreground md:text-primary" : "text-muted-foreground",
                )}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-1 flex-col">
                <h3 className="text-lg font-semibold md:text-xl">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`chore-${i}`}
                    onFocus={() => setActive(i)}
                    onClick={() => setActive(i)}
                    className={cn(
                      "w-full text-left transition-colors duration-300 outline-none focus-visible:underline",
                      open ? "text-foreground" : "text-foreground md:text-muted-foreground",
                    )}
                  >
                    {c.title}
                  </button>
                </h3>
                <div
                  id={`chore-${i}`}
                  className={cn(
                    "grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-300 ease-out",
                    open ? "md:grid-rows-[1fr] md:opacity-100" : "md:grid-rows-[0fr] md:opacity-0",
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="pt-1.5 text-[15px] leading-[23px] text-muted-foreground">{c.body}</p>
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
