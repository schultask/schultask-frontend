"use client";

import { useEffect, useMemo, useState } from "react";
import type { Lesson, LessonBlock } from "@/types/shared";
import { gateGroups, isContinue, sortedBlocks, textJson } from "@/lib/player-model";
import { Button } from "@/components/ui/button";
import { LessonBlockBody } from "@/components/lesson-content-body";
import { SelfCheck, TextBlockBody, cardClass as card } from "@/components/text-block";
import { NoteEditor, type LessonNoteState } from "./parts";
import { cn } from "@/lib/utils";

// Figma "Lesson · reading" (13:307): the article on the left (numbered cards, callout, example), and an aside
// with "On this page", the self-check card and the learner's notes.

const anchor = (block: LessonBlock) => `blk-${block.id}`;

function ArticleBlock({ block, lesson, mediaSrc }: { block: LessonBlock; lesson: Lesson; mediaSrc: string | null }) {
  if (block.type !== "text") return <LessonBlockBody block={block} title={lesson.title} mediaSrc={mediaSrc} />;
  return <TextBlockBody block={block} />;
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
  // Continue blocks hold back what follows them. `opened` is how many presses the learner has made.
  const [opened, setOpened] = useState(0);
  const groups = useMemo(() => gateGroups(blocks), [blocks]);
  const visible = blocks.filter((_, i) => groups[i] <= opened);
  const selfChecks = visible.filter((b) => b.type === "text" && textJson(b).variant === "self_check");
  const article = visible.filter((b) => !selfChecks.includes(b));
  const headings = useMemo(
    () => visible.flatMap((b) => (b.type === "text" && textJson(b).heading ? [{ id: anchor(b), label: textJson(b).heading as string }] : [])),
    [visible],
  );

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex min-w-0 flex-col gap-3">
        {article.length === 0 && <p className="text-sm text-muted-foreground">This lesson has no content yet.</p>}
        {article.map((block) => (
          <div key={block.id} id={anchor(block)} className="flex scroll-mt-4 flex-col gap-3">
            {isContinue(block) ? (
              groups[blocks.indexOf(block)] >= opened ? (
                <Button className="mx-auto" onClick={() => setOpened(groups[blocks.indexOf(block)] + 1)}>
                  {textJson(block).label || "Continue"}
                </Button>
              ) : null
            ) : (
              <ArticleBlock block={block} lesson={lesson} mediaSrc={mediaSrc(block)} />
            )}
          </div>
        ))}
      </div>
      <aside className="flex flex-col gap-3">
        <OnThisPage items={headings} />
        {selfChecks.map((b) => (
          <SelfCheck key={b.id} block={b} id={anchor(b)} />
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
