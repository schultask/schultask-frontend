"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { QuizQuestion } from "@/types/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SelectField } from "@/components/ui/select-field";
import { ProtectedMedia } from "@/components/protected-media";

// Builder fields for fill in the blanks, matching and ordering questions. The learner view is
// learner/player/question-inputs.tsx and the grading is schultask-backend/src/assignments/grading.ts.

const BLANK = "___";
const gaps = (prompt: string) => prompt.split(BLANK).length - 1;
const id = () => crypto.randomUUID();

export const isCompound = (q: QuizQuestion) => ["fill_blank", "match", "order", "hotspot", "survey", "essay", "personality"].includes(q.type ?? "");

export const newFillBlank = (): QuizQuestion => ({ id: id(), prompt: `The capital of France is ${BLANK}.`, type: "fill_blank", options: [], blanks: [[""]] });
export const newOrder = (): QuizQuestion => ({ id: id(), prompt: "", type: "order", options: [{ id: id(), text: "" }, { id: id(), text: "" }, { id: id(), text: "" }] });
export function newMatch(): QuizQuestion {
  const a = id();
  const b = id();
  return { id: id(), prompt: "", type: "match", options: [{ id: a, text: "" }, { id: b, text: "" }], pairs: [{ id: id(), left: "", correctOptionId: a }, { id: id(), left: "", correctOptionId: b }] };
}
export const newEssay = (): QuizQuestion => ({ id: id(), prompt: "", type: "essay", options: [] });
export const newSurvey = (): QuizQuestion => ({ id: id(), prompt: "", type: "survey", options: ["Agree", "Neutral", "Disagree"].map((text) => ({ id: id(), text })) });
export const newPersonality = (): QuizQuestion => ({ id: id(), prompt: "", type: "personality", options: [{ id: id(), text: "", outcome: "" }, { id: id(), text: "", outcome: "" }] });
export const newHotspot = (imageBlockId = ""): QuizQuestion => ({ id: id(), prompt: "Click where the answer is.", type: "hotspot", options: [], imageBlockId, regions: [] });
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

export type LessonImage = { id: string; label: string; src: string };

// Draw the right areas on the picture by dragging. The learner clicks once and is right if the click lands in any area.
function HotspotFields({ question, update, busy, images }: { question: QuizQuestion; update: (patch: Partial<QuizQuestion>) => void; busy: boolean; images: LessonImage[] }) {
  const image = images.find((i) => i.id === question.imageBlockId);
  const regions = question.regions ?? [];
  const [drag, setDrag] = useState<{ x: number; y: number; w: number; h: number; ox: number; oy: number } | null>(null);
  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const pct = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
    return { x: pct(((e.clientX - box.left) / box.width) * 100), y: pct(((e.clientY - box.top) / box.height) * 100) };
  };
  return (
    <div className="mt-2 flex flex-col gap-2">
      {images.length === 0 ? (
        <p className="text-xs text-muted-foreground">Add an image block with a picture to this lesson first. The question uses that picture.</p>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <Label>Picture</Label>
            <SelectField
              aria-label="Picture"
              disabled={busy}
              placeholder="Choose a picture"
              value={question.imageBlockId ?? ""}
              onChange={(v) => update({ imageBlockId: v, regions: [] })}
              options={images.map((i) => ({ value: i.id, label: i.label }))}
            />
          </div>
          {image && (
            <>
              <p className="text-xs text-muted-foreground">Drag on the picture to draw each right area. Up to 10 areas.</p>
              <div
                className="relative w-fit max-w-full cursor-crosshair touch-none select-none"
                onPointerDown={(e) => {
                  if (busy || regions.length >= 10) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const p = point(e);
                  setDrag({ ...p, w: 0, h: 0, ox: p.x, oy: p.y });
                }}
                onPointerMove={(e) => {
                  if (!drag) return;
                  const p = point(e);
                  setDrag({ ...drag, x: Math.min(p.x, drag.ox), y: Math.min(p.y, drag.oy), w: Math.abs(p.x - drag.ox), h: Math.abs(p.y - drag.oy) });
                }}
                onPointerUp={() => {
                  if (drag && drag.w >= 1 && drag.h >= 1) update({ regions: [...regions, { x: drag.x, y: drag.y, w: drag.w, h: drag.h }] });
                  setDrag(null);
                }}
              >
                <ProtectedMedia type="image" src={image.src} alt="" className="pointer-events-none max-h-80 w-auto max-w-full object-contain" />
                {[...regions, ...(drag ? [drag] : [])].map((r, i) => (
                  <span key={i} style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }} className="pointer-events-none absolute border-2 border-primary bg-primary/20" />
                ))}
              </div>
              {regions.map((_, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span>Area {i + 1}</span>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove area ${i + 1}`} disabled={busy} onClick={() => update({ regions: regions.filter((_, k) => k !== i) })}>
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}

export function CompoundQuestionFields({ question, update, busy, images = [] }: { question: QuizQuestion; update: (patch: Partial<QuizQuestion>) => void; busy: boolean; images?: LessonImage[] }) {
  if (question.type === "hotspot") return <HotspotFields question={question} update={update} busy={busy} images={images} />;

  if (question.type === "essay") return <p className="mt-2 text-xs text-muted-foreground">The learner writes a free text. It is saved for managers and not scored.</p>;

  if (question.type === "survey" || question.type === "personality") {
    const personality = question.type === "personality";
    const set = (optionId: string, patch: Partial<QuizQuestion["options"][number]>) => update({ options: question.options.map((o) => (o.id === optionId ? { ...o, ...patch } : o)) });
    return (
      <div className="mt-2 flex flex-col gap-1.5">
        <p className="text-xs text-muted-foreground">
          {personality ? "Each answer counts towards a result. The learner gets the result chosen most often." : "The learner picks one answer. There is no right answer and it is not scored."}
        </p>
        {question.options.map((option, i) => (
          <div key={option.id} className="flex items-center gap-2">
            <Input aria-label={`Answer ${i + 1}`} placeholder="Answer" disabled={busy} value={option.text} onChange={(e) => set(option.id, { text: e.target.value })} className="flex-1" />
            {personality && <Input aria-label={`Result for answer ${i + 1}`} placeholder="Result, such as Planner" disabled={busy} value={option.outcome ?? ""} onChange={(e) => set(option.id, { outcome: e.target.value })} className="w-48" />}
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove answer" disabled={busy || question.options.length <= 2} onClick={() => update({ options: question.options.filter((o) => o.id !== option.id) })}>
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" className="w-fit" disabled={busy || question.options.length >= 10} onClick={() => update({ options: [...question.options, { id: id(), text: "", ...(personality ? { outcome: "" } : {}) }] })}>
          <Plus />
          Add answer
        </Button>
      </div>
    );
  }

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
