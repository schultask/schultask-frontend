"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { QuizQuestion } from "@/types/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

// Builder fields for fill in the blanks, matching and ordering questions. The learner view is
// learner/player/question-inputs.tsx and the grading is schultask-backend/src/assignments/grading.ts.

const BLANK = "___";
const gaps = (prompt: string) => prompt.split(BLANK).length - 1;
const id = () => crypto.randomUUID();

export const isCompound = (q: QuizQuestion) => q.type === "fill_blank" || q.type === "match" || q.type === "order";

export const newFillBlank = (): QuizQuestion => ({ id: id(), prompt: `The capital of France is ${BLANK}.`, type: "fill_blank", options: [], blanks: [[""]] });
export const newOrder = (): QuizQuestion => ({ id: id(), prompt: "", type: "order", options: [{ id: id(), text: "" }, { id: id(), text: "" }, { id: id(), text: "" }] });
export function newMatch(): QuizQuestion {
  const a = id();
  const b = id();
  return { id: id(), prompt: "", type: "match", options: [{ id: a, text: "" }, { id: b, text: "" }], pairs: [{ id: id(), left: "", correctOptionId: a }, { id: id(), left: "", correctOptionId: b }] };
}
// Marking words: a multiple-choice question whose options are the words of a sentence.
export const newMarkWords = (): QuizQuestion => ({
  id: id(),
  prompt: "Mark the verbs in the sentence.",
  type: "multiple",
  style: "words",
  options: ["The", "dog", "runs", "fast"].map((text) => ({ id: id(), text })),
  correctOptionIds: [],
});

// When the prompt changes, the list of answers per gap follows the number of gaps.
export function promptPatch(question: QuizQuestion, prompt: string): Partial<QuizQuestion> {
  if (question.type !== "fill_blank") return { prompt };
  const count = gaps(prompt);
  return { prompt, blanks: Array.from({ length: count }, (_, i) => question.blanks?.[i] ?? [""]) };
}

function Move({ index, count, busy, onMove }: { index: number; count: number; busy: boolean; onMove: (to: number) => void }) {
  return (
    <>
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Move up" disabled={busy || index === 0} onClick={() => onMove(index - 1)}>
        <ArrowUp />
      </Button>
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Move down" disabled={busy || index === count - 1} onClick={() => onMove(index + 1)}>
        <ArrowDown />
      </Button>
    </>
  );
}

export function CompoundQuestionFields({ question, update, busy }: { question: QuizQuestion; update: (patch: Partial<QuizQuestion>) => void; busy: boolean }) {
  if (question.type === "fill_blank") {
    const count = gaps(question.prompt);
    return (
      <div className="mt-2 flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-muted-foreground">Write {BLANK} where the learner fills a gap.</p>
          <Button type="button" variant="secondary" size="xs" disabled={busy} onClick={() => update(promptPatch(question, `${question.prompt} ${BLANK}`))}>
            <Plus />
            Add gap
          </Button>
        </div>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex flex-col gap-1">
            <Label htmlFor={`gap-${question.id}-${i}`}>Gap {i + 1}: accepted answers (separate with ;)</Label>
            <Input
              id={`gap-${question.id}-${i}`}
              disabled={busy}
              value={(question.blanks?.[i] ?? [""]).join("; ")}
              onChange={(e) => update({ blanks: Array.from({ length: count }, (_, k) => (k === i ? e.target.value.split(";").map((a) => a.trimStart()) : (question.blanks?.[k] ?? [""]))) })}
            />
          </div>
        ))}
        <div className="flex items-center gap-2">
          <Switch id={`bank-${question.id}`} checked={!!question.wordBank} disabled={busy} onCheckedChange={(on) => update({ wordBank: on })} />
          <Label htmlFor={`bank-${question.id}`}>Learner picks from a word bank</Label>
        </div>
        {question.wordBank && (
          <div className="flex flex-col gap-1">
            <Label htmlFor={`distractors-${question.id}`}>Extra words that fit no gap (separate with ;)</Label>
            <Input id={`distractors-${question.id}`} disabled={busy} value={(question.distractors ?? []).join("; ")} onChange={(e) => update({ distractors: e.target.value.split(";").map((a) => a.trimStart()) })} />
          </div>
        )}
      </div>
    );
  }

  if (question.type === "match") {
    const pairs = question.pairs ?? [];
    const textOf = (optionId?: string) => question.options.find((o) => o.id === optionId)?.text ?? "";
    return (
      <div className="mt-2 flex flex-col gap-2">
        <p className="text-xs text-muted-foreground">Each row is one right pair. The learner sees the right-hand words in a different order.</p>
        {pairs.map((pair, i) => (
          <div key={pair.id} className="flex items-center gap-2">
            <Input
              aria-label={`Left side of pair ${i + 1}`}
              placeholder="Left"
              disabled={busy}
              value={pair.left}
              onChange={(e) => update({ pairs: pairs.map((p) => (p.id === pair.id ? { ...p, left: e.target.value } : p)) })}
              className="flex-1"
            />
            <Input
              aria-label={`Right side of pair ${i + 1}`}
              placeholder="Right"
              disabled={busy}
              value={textOf(pair.correctOptionId)}
              onChange={(e) => update({ options: question.options.map((o) => (o.id === pair.correctOptionId ? { ...o, text: e.target.value } : o)) })}
              className="flex-1"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Remove pair"
              disabled={busy || pairs.length <= 2}
              onClick={() => update({ pairs: pairs.filter((p) => p.id !== pair.id), options: question.options.filter((o) => o.id !== pair.correctOptionId) })}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="w-fit"
          disabled={busy || pairs.length >= 12}
          onClick={() => {
            const optionId = id();
            update({ options: [...question.options, { id: optionId, text: "" }], pairs: [...pairs, { id: id(), left: "", correctOptionId: optionId }] });
          }}
        >
          <Plus />
          Add pair
        </Button>
      </div>
    );
  }

  const move = (from: number, to: number) => {
    const next = [...question.options];
    next.splice(to, 0, next.splice(from, 1)[0]);
    update({ options: next });
  };
  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <p className="text-xs text-muted-foreground">List the items in the right order. The learner sees them mixed up.</p>
      {question.options.map((option, i) => (
        <div key={option.id} className="flex items-center gap-2">
          <span className="w-5 text-center text-xs font-bold text-muted-foreground">{i + 1}</span>
          <Input
            aria-label={`Item ${i + 1}`}
            disabled={busy}
            value={option.text}
            onChange={(e) => update({ options: question.options.map((o) => (o.id === option.id ? { ...o, text: e.target.value } : o)) })}
            className="flex-1"
          />
          <Move index={i} count={question.options.length} busy={busy} onMove={(to) => move(i, to)} />
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove item" disabled={busy || question.options.length <= 2} onClick={() => update({ options: question.options.filter((o) => o.id !== option.id) })}>
            <Trash2 />
          </Button>
        </div>
      ))}
      <Button type="button" variant="secondary" size="sm" className="w-fit" disabled={busy || question.options.length >= 12} onClick={() => update({ options: [...question.options, { id: id(), text: "" }] })}>
        <Plus />
        Add item
      </Button>
    </div>
  );
}
