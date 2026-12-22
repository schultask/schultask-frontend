"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Lesson, LessonBlock } from "@/types/shared";
import { sortedBlocks, textJson } from "@/lib/player-model";
import { explodeLongText, groupPages, pairSideBlocks } from "@/lib/lesson-pages";
import { imageOptions } from "@/lib/image-block";
import { Button } from "@/components/ui/button";
import { LessonBlockBody, SideBySide } from "@/components/lesson-content-body";
import { TextBlockBody, cardClass as card } from "@/components/text-block";
import { NoteEditor, type LessonNoteState } from "./parts";
import { cn } from "@/lib/utils";

// Figma "Lesson · reading" (13:307): the article on the left and an aside with the steps and the learner's notes.

const anchor = (block: LessonBlock) => `blk-${block.id}`;

function ArticleBlock({ block, lesson, mediaSrc }: { block: LessonBlock; lesson: Lesson; mediaSrc: string | null }) {
  if (block.type !== "text") return <LessonBlockBody block={block} title={lesson.title} mediaSrc={mediaSrc} />;
  return <TextBlockBody block={block} />;
}

// The side list of steps. Each step is named by its first heading, and the first one is the introduction.
function StepList({ steps, current, onPick }: { steps: string[]; current: number; onPick: (n: number) => void }) {
  if (steps.length < 2) return null;
  return (
    <nav aria-label="Steps" className={cn(card, "flex flex-col gap-2")}>
      <p className="text-[13px] font-extrabold text-foreground">Steps</p>
      {steps.map((label, n) => (
        <button
          key={n}
          type="button"
          onClick={() => onPick(n)}
          aria-current={current === n ? "step" : undefined}
          className={cn("text-left text-[13px] outline-none focus-visible:underline", current === n ? "font-bold text-primary" : "font-medium text-muted-foreground hover:text-foreground")}
        >
          {n + 1}. {label}
        </button>
      ))}
    </nav>
  );
}

// A lesson is read one page at a time. The pages come from lib/lesson-pages, so the offline player shows the same ones.
export function ReadingLesson({
  lesson,
  mediaSrc,
  note,
  className,
  resumeKey,
}: {
  lesson: Lesson;
  mediaSrc: (block: LessonBlock) => string | null;
  note?: LessonNoteState;
  className?: string;
  // When set, the step the learner is on is kept in this browser under this key, so a reload opens the same step.
  resumeKey?: string;
}) {
  const blocks = useMemo(() => explodeLongText(sortedBlocks(lesson)), [lesson]);
  const pages = useMemo(() => groupPages(blocks), [blocks]);
  const [page, setPage] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const last = Math.max(0, pages.length - 1);
  const current = Math.min(page, last);
  const steps = useMemo(
    () => pages.map((p, n) => p.map((b) => (b.type === "text" && textJson(b).variant !== "self_check" ? textJson(b).heading ?? (textJson(b).variant === "example" ? textJson(b).title : undefined) : undefined)).find(Boolean) ?? (n === 0 ? "Introduction" : p[0]?.type === "practice" ? "Practice" : p[0]?.type === "interactive" ? "Explore" : p[0] && textJson(p[0]).variant === "statement" ? "Key idea" : "More")),
    [pages],
  );

  // Opens on the step the learner was on. A saved step beyond the end (the lesson got shorter) is cut back by `current`.
  useEffect(() => {
    if (!resumeKey) return;
    const saved = Number(window.localStorage.getItem(resumeKey));
    if (Number.isInteger(saved) && saved > 0) setPage(saved);
  }, [resumeKey]);

  const go = useCallback(
    (n: number) => {
      const next = Math.max(0, Math.min(last, n));
      setPage(next);
      if (resumeKey) window.localStorage.setItem(resumeKey, String(next));
      scroller.current?.scrollTo(0, 0);
    },
    [last, resumeKey],
  );

  // Left and right arrow keys move between steps, unless the learner is typing.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (e.key === "ArrowRight") go(current + 1);
      if (e.key === "ArrowLeft") go(current - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, go]);

  const blocksOnPage = pages[current] ?? [];

  return (
    <div className={cn("grid min-h-0 flex-1 gap-8 lg:grid-cols-[minmax(0,1fr)_260px]", className)}>
      <div className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-foreground/15 bg-card px-5 pt-3 pb-4 shadow-sm sm:px-6">
        <ScrollArea viewportRef={scroller} className="flex-1">
          <div className="m-auto flex w-full flex-col gap-4 py-2 pr-4">
        {pages.length === 0 && <p className="text-sm text-muted-foreground">This lesson has no content yet.</p>}
        {pairSideBlocks(blocksOnPage).map((item) => {
          const first = Array.isArray(item) ? item[0] : item;
          const render = (block: LessonBlock) => (
            <div key={block.id} id={anchor(block)} className="flex flex-col gap-3">
              <ArticleBlock block={block} lesson={lesson} mediaSrc={mediaSrc(block)} />
            </div>
          );
          return Array.isArray(item) ? (
            <SideBySide key={first.id} layout={imageOptions(item[0]).layout} picture={render(item[0])} text={render(item[1])} />
          ) : (
            render(item)
          );
        })}
          </div>
        </ScrollArea>
        {pages.length > 1 && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border pt-3">
            <Button variant="outline" onClick={() => go(current - 1)} disabled={current === 0} aria-label="Previous step">
              <ArrowLeft className="size-4" /> Back
            </Button>
            <div className="flex items-center gap-1.5" aria-label={`Step ${current + 1} of ${pages.length}`}>
              {pages.map((_, n) => (
                <button key={n} type="button" onClick={() => go(n)} aria-label={`Go to step ${n + 1}`} className={cn("size-2 rounded-full transition-colors", n === current ? "w-5 bg-primary" : n < current ? "bg-primary/50" : "bg-border")} />
              ))}
              <span className="ml-2 text-xs font-medium text-muted-foreground">
                {current + 1} / {pages.length}
              </span>
            </div>
            <Button onClick={() => go(current + 1)} disabled={current === last} aria-label="Next step">
              Next <ArrowRight className="size-4" />
            </Button>
          </div>
        )}
      </div>
      <aside className="flex min-h-0 flex-col max-lg:hidden">
        <ScrollArea className="flex-1"><div className="flex flex-col gap-3">
        <StepList steps={steps} current={current} onPick={go} />
        {note?.available && (
          <section className={cn(card, "flex flex-col gap-1.5")}>
            <h2 className="text-[13px] font-extrabold text-foreground">Your notes</h2>
            <NoteEditor note={note} />
          </section>
        )}
        </div></ScrollArea>
      </aside>
    </div>
  );
}
