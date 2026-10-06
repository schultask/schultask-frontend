"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, Loader2, Mail, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useInView } from "./mock-stage";
import { d } from "./mock-ui";

// The Course Studio flow (Figma 62:1600 "Describe the course" and 62:2230 "AI is drafting"), told as a
// short chat: the admin describes a course, the AI drafts it step by step, then the outline is ready
// to review. Colours, chips and wording follow those frames and components/admin/studio-*.tsx.
const PROMPT = "Practical AI use at work: writing good prompts, protecting customer data and checking AI output.";
const OPTIONS = ["All employees", "4 modules", "English", "Friendly"];
const STEPS = [
  { title: "Reading your brief", done: "Topic, audience and tone understood" },
  { title: "Outlining modules", done: "4 modules and 12 lessons planned" },
  { title: "Writing lessons", done: "12 lessons written" },
];
const MODULES = ["Basics of AI at work", "Writing good prompts"];

// Script stages: 1 prompt typed, 2 to 5 drafting (step and progress below), 6 outline ready.
const STAGE = { prompt: 1, draft: 2, ready: 6 } as const;
const DRAFT = [
  { step: 0, pct: 8 },
  { step: 1, pct: 32 },
  { step: 2, pct: 54 },
  { step: 2, pct: 86 },
];

export function AiAuthorChat({ label, className }: { label: string; className?: string }) {
  const [ref, live] = useInView<HTMLDivElement>(false);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [s, setS] = useState<number>(STAGE.ready);
  const [chars, setChars] = useState(PROMPT.length);

  useEffect(() => {
    if (live) setEntered(true);
  }, [live]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReady(true);
      return;
    }
    if (!live) return;
    let timer = 0;
    // A pending wait is simply dropped when the effect cleans up, which stops the script.
    const wait = (ms: number) => new Promise<void>((r) => void (timer = window.setTimeout(r, ms)));
    void (async () => {
      for (;;) {
        setS(0);
        setChars(0);
        setReady(true);
        await wait(700);
        setS(STAGE.prompt);
        for (let i = 1; i <= PROMPT.length; i++) {
          setChars(i);
          await wait(22);
        }
        await wait(600);
        for (let i = 0; i < DRAFT.length; i++) {
          setS(STAGE.draft + i);
          await wait(1100);
        }
        setS(STAGE.ready);
        await wait(6000);
      }
    })();
    return () => window.clearTimeout(timer);
  }, [live]);

  const draft = s >= STAGE.ready ? { step: STEPS.length, pct: 100 } : DRAFT[Math.min(Math.max(s - STAGE.draft, 0), DRAFT.length - 1)];
  const feed = useRef<HTMLDivElement>(null);
  const typing = s === STAGE.prompt && chars < PROMPT.length;

  // The card has a fixed height. When a message arrives, the feed glides up to keep the newest one in
  // view; older messages stay reachable by scrolling.
  const promptDone = chars === PROMPT.length;
  useEffect(() => {
    const el = feed.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: calm ? "auto" : "smooth" });
  }, [s, promptDone]);

  return (
    <div ref={ref} role="img" aria-label={label} data-live={entered ? "" : undefined} className={cn("mk-stage", className)}>
      <div aria-hidden className="mk-window flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-foreground h-[430px] shadow-[0_28px_70px_-10px_rgba(51,46,128,0.38)] dark:shadow-[0_28px_70px_-10px_rgba(0,0,0,0.7)]">
        <div className={cn("flex min-h-0 flex-1 flex-col", !ready && "mk-hold")}>
          <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary-tint text-primary">
              <Sparkles className="size-3.5" strokeWidth={1.75} />
            </span>
            <div className="leading-tight">
              <p className="text-[13px] font-semibold">AI Author Studio</p>
              <p className="text-[11px] text-muted-foreground">New course</p>
            </div>
          </div>

          <div ref={feed} className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
          <div className="flex min-h-full flex-col justify-end gap-3 px-4 py-3.5">
            {s >= STAGE.prompt && (
              <div className="mk-enter flex max-w-[92%] flex-col gap-2 self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-[13px] leading-[19px] text-primary-foreground">
                <p>
                  {PROMPT.slice(0, chars)}
                  {typing && <span className="mk-blink ml-px inline-block h-3 w-px translate-y-0.5 bg-current" />}
                </p>
                {chars === PROMPT.length && (
                  <div className="mk-enter flex flex-wrap gap-1">
                    {OPTIONS.map((o) => (
                      <span key={o} className="rounded-md bg-primary-foreground/15 px-1.5 py-0.5 text-[10px] font-medium">
                        {o}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {s >= STAGE.draft && (
              <div className="mk-enter flex flex-col gap-3 rounded-xl border border-border bg-background p-3.5">
                <div className="flex items-baseline justify-between">
                  <div className="leading-tight">
                    <p className="text-[13px] font-semibold">Drafting your course</p>
                    <p className="text-[11px] text-muted-foreground">{s >= STAGE.ready ? "Finished" : "About a minute left"}</p>
                  </div>
                  <span className="text-xs font-semibold">{draft.pct}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out" style={{ width: `${draft.pct}%` }} />
                </div>
                <ul className="flex flex-col gap-1.5">
                  {STEPS.map((st, i) => {
                    const done = i < draft.step;
                    const current = i === draft.step;
                    return (
                      <li key={st.title} className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5", current && "bg-primary-tint")}>
                        {done ? (
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-primary-foreground">
                            <Check className="size-3" strokeWidth={3} />
                          </span>
                        ) : current ? (
                          <Loader2 className="size-5 shrink-0 animate-spin text-primary" strokeWidth={1.75} />
                        ) : (
                          <span className="size-5 shrink-0 rounded-full border border-border" />
                        )}
                        <span className={cn("leading-tight", !done && !current && "text-muted-foreground")}>
                          <span className="block text-xs font-semibold">{st.title}</span>
                          <span className="block text-[11px] text-muted-foreground">{current && i === 2 ? `Lesson ${s === STAGE.draft + 3 ? 11 : 7} of 12` : done || current ? st.done : i === 2 ? "Lesson by lesson" : "Starts after the lessons"}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {s >= STAGE.ready && (
              <div className="mk-enter flex flex-col gap-2.5 rounded-xl border border-border bg-background p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] leading-tight font-semibold">
                    AI at work
                    <span className="block text-[11px] font-normal text-muted-foreground">4 modules · 12 lessons</span>
                  </p>
                  <span className="rounded-full bg-success-tint px-2 py-0.5 text-[10px] font-medium text-success">Draft ready</span>
                </div>
                {MODULES.map((m, i) => (
                  <p key={m} className="mk-enter flex items-center gap-2.5 rounded-lg bg-secondary px-2.5 py-2 text-xs font-medium" style={d(i + 1)}>
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-primary-foreground">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                    {m}
                  </p>
                ))}
                <p className="px-1 text-[11px] font-medium text-primary">+ 2 more modules and a final quiz</p>
                <div className="flex gap-2">
                  <span className="flex-1 rounded-lg bg-primary py-2 text-center text-xs font-semibold text-primary-foreground">Review draft</span>
                  <span className="rounded-lg border border-border px-3 py-2 text-xs font-medium">Regenerate</span>
                </div>
                <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <Mail className="size-3" aria-hidden /> You review and edit before anything goes live.
                </p>
              </div>
            )}
          </div>
          </div>

          <div className="border-t border-border p-3">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-background py-1.5 pr-1.5 pl-3 text-xs text-muted-foreground">
              <span className="flex-1">Ask for changes…</span>
              <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <ArrowUp className="size-3.5" aria-hidden />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
