"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import type { QuizAnswer, QuizQuestion } from "@/types/shared";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProtectedMedia } from "@/components/protected-media";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { cn } from "@/lib/utils";

// Inputs for the question types that take a list as the answer: fill in the blanks, matching and ordering.
// The answer is a list of strings (one per gap, per pair, or the option ids in the learner's order).
// The same rules grade it on the server (schultask-backend/src/assignments/grading.ts) and in the SCORM
// export (player.js).

export const BLANK = "___";
export const isUngraded = (q: QuizQuestion) => q.type === "survey" || q.type === "essay" || q.type === "personality";
export const isListQuestion = (q: QuizQuestion) => q.type === "fill_blank" || q.type === "match" || q.type === "order";

const gapCount = (q: QuizQuestion) => q.blankCount ?? q.prompt.split(BLANK).length - 1;

export const listOf = (q: QuizQuestion, answer: QuizAnswer | undefined): string[] => {
  const given = Array.isArray(answer) ? answer : [];
  if (q.type === "order") return given.length === q.options.length ? given : q.options.map((o) => o.id);
  const size = q.type === "match" ? (q.pairs?.length ?? 0) : gapCount(q);
  return Array.from({ length: size }, (_, i) => given[i] ?? "");
};

// Ordering is always answerable, the others need every gap or pair filled.
export const isListAnswered = (q: QuizQuestion, answer: QuizAnswer | undefined) => q.type === "order" || listOf(q, answer).every((v) => v.trim() !== "");

export const listHint = (q: QuizQuestion) =>
  q.type === "fill_blank" ? (q.wordBank ? "Choose a word for each gap." : "Type a word for each gap.") : q.type === "match" ? "Match each item with its partner." : "Put the items in the right order.";

export function ListQuestionInput({
  question,
  value,
  onChange,
  locked,
  correct,
}: {
  question: QuizQuestion;
  value: string[];
  onChange: (next: string[]) => void;
  locked: boolean;
  // Set after checking: whether the whole answer was right, to colour the fields.
  correct: boolean | null;
}) {
  const set = (i: number, v: string) => onChange(value.map((x, k) => (k === i ? v : x)));
  const tone = correct === null ? "" : correct ? "border-success" : "border-destructive";

  if (question.type === "fill_blank") {
    const parts = question.prompt.split(BLANK);
    const bank = Array.isArray(question.wordBank) ? question.wordBank : null;
    return (
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2 text-[15px] leading-9 text-foreground">
        {parts.map((part, i) => (
          <span key={i} className="contents">
            <span className="whitespace-pre-wrap">{part}</span>
            {i < parts.length - 1 &&
              (bank ? (
                <SelectField
                  aria-label={`Gap ${i + 1}`}
                  className={cn("inline-flex h-9 w-40", tone)}
                  disabled={locked}
                  placeholder="Choose"
                  value={value[i] ?? ""}
                  onChange={(v) => set(i, v)}
                  options={bank.map((w) => ({ value: w, label: w }))}
                />
              ) : (
                <Input aria-label={`Gap ${i + 1}`} autoComplete="off" maxLength={200} disabled={locked} value={value[i] ?? ""} onChange={(e) => set(i, e.target.value)} className={cn("inline-block h-9 w-40", tone)} />
              ))}
          </span>
        ))}
      </div>
    );
  }

  if (question.type === "match") {
    return (
      <div className="flex flex-col gap-2.5">
        {(question.pairs ?? []).map((pair, i) => (
          <div key={pair.id} className="grid items-center gap-2 sm:grid-cols-2">
            <p className="rounded-lg border border-border bg-background px-3.5 py-2.5 text-[15px] font-medium text-foreground">{pair.left}</p>
            <SelectField
              aria-label={`Match for ${pair.left}`}
              className={tone}
              disabled={locked}
              placeholder="Choose"
              value={value[i] ?? ""}
              onChange={(v) => set(i, v)}
              options={question.options.map((o) => ({ value: o.id, label: o.text }))}
            />
          </div>
        ))}
      </div>
    );
  }

  const move = (from: number, to: number) => {
    const next = [...value];
    next.splice(to, 0, next.splice(from, 1)[0]);
    onChange(next);
  };
  return (
    <ol className="flex flex-col gap-2">
      {value.map((id, i) => (
        <li key={id} className={cn("flex items-center gap-3 rounded-[10px] border bg-background px-4 py-3 text-[15px] font-medium text-foreground", tone || "border-border")}>
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold" aria-hidden>
            {i + 1}
          </span>
          <span className="flex-1">{question.options.find((o) => o.id === id)?.text}</span>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Move up" disabled={locked || i === 0} onClick={() => move(i, i - 1)}>
            <ArrowUp />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Move down" disabled={locked || i === value.length - 1} onClick={() => move(i, i + 1)}>
            <ArrowDown />
          </Button>
        </li>
      ))}
    </ol>
  );
}

type Region = { x: number; y: number; w: number; h: number };

// Click the picture where the answer is. After checking, the right areas show as outlines.
export function HotspotInput({ src, value, onChange, locked, regions }: { src: string; value: string; onChange: (next: string) => void; locked: boolean; regions?: Region[] }) {
  const [x, y] = value.split(",").map(Number);
  const placed = value !== "" && Number.isFinite(x) && Number.isFinite(y);
  function pick(e: React.MouseEvent<HTMLDivElement>) {
    if (locked) return;
    const box = e.currentTarget.getBoundingClientRect();
    const round = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
    onChange(`${round(((e.clientX - box.left) / box.width) * 100)},${round(((e.clientY - box.top) / box.height) * 100)}`);
  }
  return (
    <div className="flex flex-col gap-2">
      <div
        role="button"
        tabIndex={0}
        aria-label="Picture. Click where the answer is."
        className={cn("relative w-fit max-w-full rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", locked ? "cursor-default" : "cursor-crosshair")}
        onClick={pick}
        onKeyDown={(e) => {
          // Keyboard: arrows move the mark from the middle, in 5 percent steps.
          const step = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
          if (!step || locked) return;
          e.preventDefault();
          const from = placed ? [x, y] : [50, 50];
          onChange(`${Math.min(100, Math.max(0, from[0] + step[0]))},${Math.min(100, Math.max(0, from[1] + step[1]))}`);
        }}
      >
        <ProtectedMedia type="image" src={src} alt="" className="max-h-96 w-auto max-w-full rounded-lg object-contain" />
        {(regions ?? []).map((r, i) => (
          <span key={i} aria-hidden style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }} className="pointer-events-none absolute rounded-sm border-2 border-success bg-success/20" />
        ))}
        {placed && <span aria-hidden style={{ left: `${x}%`, top: `${y}%` }} className="pointer-events-none absolute size-4.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-destructive shadow" />}
      </div>
      <p className="text-xs text-muted-foreground">{placed ? "Click again to move your mark." : "Click the picture, or focus it and use the arrow keys."}</p>
    </div>
  );
}

export function EssayInput({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  return <Textarea aria-label="Your answer" rows={5} maxLength={2000} value={value} onChange={(e) => onChange(e.target.value)} />;
}
