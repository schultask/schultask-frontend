"use client";

import { useEffect, useMemo, useState } from "react";
import type { Lesson, LessonBlock } from "@/types/shared";
import { sortedBlocks, textJson } from "@/lib/player-model";
import { LessonBlockBody, SanitizedHtml } from "@/components/lesson-content-body";
import { NoteEditor, type LessonNoteState } from "./parts";
import { cn } from "@/lib/utils";

// Figma "Lesson · reading" (13:307): the article on the left (numbered cards, callout, example), and an aside
// with "On this page", the self-check card and the learner's notes.

const body = "rich-content text-[15px] leading-[1.55] text-muted-foreground";
const card = "rounded-xl border border-border bg-card px-4 py-3.5";
const anchor = (block: LessonBlock) => `blk-${block.id}`;

function ArticleBlock({ block, lesson, mediaSrc }: { block: LessonBlock; lesson: Lesson; mediaSrc: string | null }) {
  if (block.type !== "text") return <LessonBlockBody block={block} title={lesson.title} mediaSrc={mediaSrc} />;
  const json = textJson(block);
  if (json.variant === "cards") {
    return (
      <>
        {(json.items ?? []).map((item, i) => (
          <div key={item.title} className={cn(card, "flex items-start gap-3.5")}>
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
    );
  }
  if (json.variant === "callout") {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-warning/50 bg-warning-tint px-4 py-3.5 text-[13px] text-warning">
        <p className="font-extrabold">{json.label ?? "Remember"}</p>
        <p className="flex-1 leading-[1.45] font-medium">{json.body}</p>
      </div>
    );
  }
  if (json.variant === "example") {
    return (
      <div className={cn(card, "flex flex-col gap-1.5")}>
        <p className="text-sm font-bold text-foreground">{json.title ?? "Example"}</p>
        <p className="text-[13px] leading-normal text-muted-foreground">{json.body}</p>
      </div>
    );
  }
  return json.body ? <SanitizedHtml html={json.body} className={body} /> : null;
}

function SelfCheck({ block }: { block: LessonBlock }) {
  const json = textJson(block);
  const [shown, setShown] = useState(false);
  return (
    <section id={anchor(block)} className="flex flex-col gap-2.5 rounded-xl bg-muted px-4 py-3.5">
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

function OnThisPage({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        const first = items.find((i) => visible.has(i.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "0px 0px -55% 0px" },
    );
    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);
  if (items.length < 2) return null;
  return (
    <nav aria-label="On this page" className={cn(card, "flex flex-col gap-2")}>
      <p className="text-[13px] font-extrabold text-foreground">On this page</p>
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
            setActive(item.id);
          }}
          aria-current={active === item.id ? "location" : undefined}
          className={cn("text-[13px] outline-none focus-visible:underline", active === item.id ? "font-bold text-primary" : "font-medium text-muted-foreground hover:text-foreground")}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

export function ReadingLesson({
  lesson,
  mediaSrc,
  note,
}: {
  lesson: Lesson;
  mediaSrc: (block: LessonBlock) => string | null;
  note: LessonNoteState;
}) {
  const blocks = useMemo(() => sortedBlocks(lesson), [lesson]);
  const selfChecks = blocks.filter((b) => b.type === "text" && textJson(b).variant === "self_check");
  const article = blocks.filter((b) => !selfChecks.includes(b));
  const headings = useMemo(
    () => blocks.flatMap((b) => (b.type === "text" && textJson(b).heading ? [{ id: anchor(b), label: textJson(b).heading as string }] : [])),
    [blocks],
  );

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex min-w-0 flex-col gap-3">
        {article.length === 0 && <p className="text-sm text-muted-foreground">This lesson has no content yet.</p>}
        {article.map((block) => (
          <div key={block.id} id={anchor(block)} className="flex scroll-mt-4 flex-col gap-3">
            <ArticleBlock block={block} lesson={lesson} mediaSrc={mediaSrc(block)} />
          </div>
        ))}
      </div>
      <aside className="flex flex-col gap-3">
        <OnThisPage items={headings} />
        {selfChecks.map((b) => (
          <SelfCheck key={b.id} block={b} />
        ))}
        {note.available && (
          <section className={cn(card, "flex flex-col gap-1.5")}>
            <h2 className="text-[13px] font-extrabold text-foreground">Your notes</h2>
            <NoteEditor note={note} />
          </section>
        )}
      </aside>
    </div>
  );
}
