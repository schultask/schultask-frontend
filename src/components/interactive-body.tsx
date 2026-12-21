"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { hasInteractiveContent, type InteractiveContent } from "@/lib/interactive";
import type { Hotspot } from "@/lib/image-block";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

// Learner view of an interactive block. The SCORM export plays the same content in
// schultask-backend/src/export/scorm/templates/player.js, so a change here needs one there.

function Flashcard({ front, back }: { front: string; back: string }) {
  const [turned, setTurned] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={turned}
      onClick={() => setTurned((v) => !v)}
      className={cn(
        "flex min-h-24 w-full items-center justify-center rounded-xl border px-5 py-4 text-center text-base outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
        turned ? "border-primary bg-primary/5 text-foreground" : "border-border bg-card text-foreground hover:bg-accent",
      )}
    >
      <span>{turned ? back : front}</span>
      <span className="sr-only">{turned ? "Answer shown. Press to see the question again." : "Press to see the answer."}</span>
    </button>
  );
}

export function InteractiveBody({ content }: { content: InteractiveContent }) {
  if (!hasInteractiveContent(content)) return <p className="text-sm text-muted-foreground">No content added to this block yet.</p>;

  if (content.kind === "accordion") {
    return (
      <div className="flex flex-col gap-2">
        {content.items.map((item, i) => (
          <Collapsible key={i} className="rounded-xl border border-border bg-card">
            <CollapsibleTrigger className="group/acc flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 rounded-xl">
              {item.title}
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/acc:rotate-180" aria-hidden />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <p className="px-4 pb-3 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">{item.body}</p>
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>
    );
  }

  if (content.kind === "flashcards") {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {content.cards.map((card, i) => (
          <Flashcard key={i} front={card.front} back={card.back} />
        ))}
      </div>
    );
  }

  return (
    <ol className="flex flex-col gap-4 border-l-2 border-primary/30 pl-5">
      {content.events.map((event, i) => (
        <li key={i} className="relative">
          <span className="absolute top-1.5 -left-[1.6rem] size-2.5 rounded-full bg-primary" aria-hidden />
          <time className="text-xs font-medium text-muted-foreground">{event.date}</time>
          <p className="text-sm font-semibold text-foreground">{event.title}</p>
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">{event.body}</p>
        </li>
      ))}
    </ol>
  );
}

// Numbered pins over an image. A pin pulses until it is opened, and its tip shows under the image.
export function HotspotLayer({ hotspots }: { hotspots: Hotspot[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const active = hotspots.find((h) => h.id === open);
  return (
    <>
      {hotspots.map((h, i) => (
        <button
          key={h.id}
          type="button"
          aria-expanded={open === h.id}
          aria-label={`Tip ${i + 1}: ${h.title}`}
          onClick={() => {
            setOpen(open === h.id ? null : h.id);
            setSeen((s) => new Set(s).add(h.id));
          }}
          style={{ left: `${h.x}%`, top: `${h.y}%` }}
          className="absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-primary text-xs font-bold text-primary-foreground shadow-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          {!seen.has(h.id) && <span className="absolute inset-0 rounded-full bg-primary motion-safe:animate-ping" aria-hidden />}
          <span className="relative">{i + 1}</span>
        </button>
      ))}
      {active && (
        <div role="note" className="absolute inset-x-2 bottom-2 rounded-lg border border-border border-l-4 border-l-primary bg-card p-3 text-sm shadow-lg">
          <p className="font-semibold text-foreground">{active.title}</p>
          <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{active.body}</p>
        </div>
      )}
    </>
  );
}
