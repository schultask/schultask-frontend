"use client";

import { useState } from "react";
import type { LessonBlock } from "@/types/shared";
import type { TextBlockJson } from "@/types/proposed";
import { textJson } from "@/lib/player-model";
import { SanitizedHtml } from "@/components/lesson-content-body";
import { cn } from "@/lib/utils";

// The one place that knows how a text block looks. The learner player, the author Preview and the
// non-reading player all render through it, so a text variant cannot show in one and vanish in another.
// TEXT_VARIANTS is a Record over every variant, so adding a variant to TextBlockJson fails to compile
// until it has a renderer here.

export const textBodyClass = "rich-content text-[17px] leading-[1.65] text-muted-foreground";
export const cardClass = "rounded-xl border border-border bg-card px-4 py-3.5";

type Variant = NonNullable<TextBlockJson["variant"]>;

export function SelfCheck({ block, id }: { block: LessonBlock; id?: string }) {
  const json = textJson(block);
  const [shown, setShown] = useState(false);
  return (
    <section id={id} className="flex flex-col gap-2.5 rounded-xl bg-muted px-4 py-3.5">
      <h2 className="text-[13px] font-extrabold text-foreground">{json.heading ?? "Check yourself"}</h2>
      <p className="text-[13px] leading-[1.45] font-medium text-muted-foreground">{json.prompt}</p>
      {shown && <p className="rounded-lg bg-card px-3 py-2.5 text-[13px] leading-[1.45] text-foreground">{json.answer}</p>}
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-expanded={shown}
        className="h-8 w-fit rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {shown ? "Hide answer" : "Show answer"}
      </button>
    </section>
  );
}

const TEXT_VARIANTS: Record<Variant, (block: LessonBlock, json: TextBlockJson) => React.ReactNode> = {
  paragraph: (_block, json) => (json.body ? <SanitizedHtml html={json.body} className={textBodyClass} /> : null),
  cards: (_block, json) => (
    <>
      {(json.items ?? []).map((item, i) => (
        <div key={item.title} className={cn(cardClass, "flex items-start gap-3.5")}>
          <span className="flex size-7.5 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-extrabold text-primary-foreground">
            {i + 1}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-sm font-bold text-foreground">{item.title}</p>
            <p className="text-[13px] leading-[1.45] text-muted-foreground">{item.body}</p>
          </div>
        </div>
      ))}
    </>
  ),
  callout: (_block, json) => (
    <div className="flex items-center gap-3 rounded-xl border border-warning/50 bg-warning-tint px-4 py-3.5 text-[13px] text-warning">
      <p className="font-extrabold">{json.label ?? "Remember"}</p>
      <p className="flex-1 leading-[1.45] font-medium">{json.body}</p>
    </div>
  ),
  example: (_block, json) => (
    <div className={cn(cardClass, "flex flex-col gap-1.5")}>
      <p className="text-sm font-bold text-foreground">{json.title ?? "Example"}</p>
      <p className="text-[13px] leading-normal text-muted-foreground">{json.body}</p>
    </div>
  ),
  self_check: (block) => <SelfCheck block={block} />,
  // The learner's player turns this into a button. Everywhere else it only marks where the pause is.
  continue: (_block, json) => (
    <div className="flex items-center gap-3 text-xs font-bold tracking-wide text-muted-foreground uppercase">
      <span className="h-px flex-1 bg-border" />
      {json.label || "Continue"} button
      <span className="h-px flex-1 bg-border" />
    </div>
  ),
  statement: (_block, json) =>
    json.body ? (
      <div className="rounded-2xl bg-primary/10 px-6 py-6">
        <SanitizedHtml html={json.body} className="rich-content text-2xl leading-snug font-bold text-foreground" />
      </div>
    ) : null,
  quote: (_block, json) =>
    json.body ? (
      <blockquote className="flex flex-col gap-2 border-l-4 border-primary py-1 pl-5">
        <SanitizedHtml html={json.body} className="rich-content text-xl leading-snug text-foreground italic" />
        {json.label && <cite className="text-sm text-muted-foreground not-italic">{json.label}</cite>}
      </blockquote>
    ) : null,
  steps: (_block, json) => (
    <ol className="flex flex-col">
      {(json.items ?? []).map((item, i, all) => (
        <li key={item.title} className="relative flex gap-4 pb-5 last:pb-0">
          <span className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">{i + 1}</span>
          {i < all.length - 1 && <span aria-hidden className="absolute top-8 bottom-0 left-4 w-0.5 -translate-x-1/2 bg-border" />}
          <div className="flex min-w-0 flex-col gap-0.5 pt-1">
            <p className="text-base font-bold text-foreground">{item.title}</p>
            <p className="text-[15px] leading-normal text-muted-foreground">{item.body}</p>
          </div>
        </li>
      ))}
    </ol>
  ),
};

export function TextBlockBody({ block }: { block: LessonBlock }) {
  const json = textJson(block);
  return <>{TEXT_VARIANTS[json.variant ?? "paragraph"]?.(block, json) ?? TEXT_VARIANTS.paragraph(block, json)}</>;
}
