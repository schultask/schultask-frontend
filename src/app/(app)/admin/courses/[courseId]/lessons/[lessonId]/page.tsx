"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Plus, Save, Trash2, Upload } from "lucide-react";
import type { Course, CourseModule, LessonBlock, LessonContentType, QuizQuestion, QuizQuestionType } from "@/types/shared";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { imageHotspots, imageOptions, imagePlaceholder, type Hotspot, type ImageOptions } from "@/lib/image-block";
import { ImagePlaceholder } from "@/components/image-placeholder";
import { FindPictureButton } from "@/components/picture-picker";
import { interactiveContent, type InteractiveContent } from "@/lib/interactive";
import { HotspotEditor, InteractiveEditor } from "@/components/admin/interactive-editor";
import { CompoundQuestionFields, isCompound, newEssay, newFillBlank, newHotspot, newMarkWords, newMatch, newOrder, newPersonality, newSurvey, promptPatch, type LessonImage } from "@/components/admin/question-kinds-editor";
import { CONTENT_TYPES, CONTENT_TYPE_ICON, CONTENT_TYPE_LABEL, CONTENT_TYPE_DESCRIPTION, CONTENT_TYPE_TINT } from "@/lib/content-types";
import { RequireAuth } from "@/components/require-auth";
import { BuilderHeaderBar } from "@/components/builder-header-bar";
import { BuilderBreadcrumb } from "@/components/builder-breadcrumb";
import { ProtectedMedia } from "@/components/protected-media";
import { RichTextEditor } from "@/components/rich-text-editor";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BLOCK_CHANGES, LESSON_CHANGES, RegenerateButton } from "@/components/admin/regenerate-button";
import { CourseBlocked } from "@/components/admin/course-lock";
import { LessonHistory } from "@/components/admin/lesson-history";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type CourseWithModules = Course & { modules: CourseModule[] };

const withoutKey = (obj: Record<string, unknown>, key: string) => Object.fromEntries(Object.entries(obj).filter(([k]) => k !== key));

// Where an AI-written part came from in the author's document, or that the document does not back it.
function SourceNote({ extras }: { extras: Record<string, unknown> }) {
  const source = extras.source as { document?: string; quote?: string } | undefined;
  if (source?.quote)
    return (
      <p className="rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">Source{source.document ? `: ${source.document}` : ""}.</span> “{source.quote}”
      </p>
    );
  if (extras.unsourced === true)
    return <p className="rounded-lg bg-warning-tint px-3 py-2 text-xs font-medium text-warning">Your document does not back this part. Check it, or edit the text to clear this note.</p>;
  return null;
}

// The text block's own fields besides the body (today: minSeconds), kept when the body is saved.
function textExtras(block: LessonBlock): Record<string, unknown> {
  const json = block.contentJson;
  return json && typeof json === "object" ? { ...(json as Record<string, unknown>) } : {};
}

function textMinSeconds(block: LessonBlock): number {
  const value = textExtras(block).minSeconds;
  return typeof value === "number" && value > 0 ? value : 0;
}

function textBody(block: LessonBlock): string {
  const json = block.contentJson;
  if (json && typeof json === "object" && "body" in json && typeof json.body === "string") {
    return json.body;
  }
  return "";
}

function quizContent(block: LessonBlock): { questions: QuizQuestion[]; passingScorePct: number; maxAttempts: number } {
  const json = block.contentJson;
  const questions =
    json && typeof json === "object" && "questions" in json && Array.isArray(json.questions)
      ? (json.questions as QuizQuestion[])
      : [];
  const passingScorePct =
    json && typeof json === "object" && "passingScorePct" in json && typeof json.passingScorePct === "number"
      ? json.passingScorePct
      : 0;
  // 0 = learners may retry as often as they like (the default).
  const maxAttempts =
    json && typeof json === "object" && "maxAttempts" in json && typeof json.maxAttempts === "number" && json.maxAttempts > 0
      ? json.maxAttempts
      : 0;
  return { questions, passingScorePct, maxAttempts };
}

function newQuestion(): QuizQuestion {
  const optionId = crypto.randomUUID();
  return {
    id: crypto.randomUUID(),
    prompt: "",
    type: "single",
    options: [{ id: optionId, text: "" }, { id: crypto.randomUUID(), text: "" }],
    correctOptionId: optionId,
  };
}

function newTrueFalse(): QuizQuestion {
  const yes = crypto.randomUUID();
  return { id: crypto.randomUUID(), prompt: "", type: "single", options: [{ id: yes, text: "True" }, { id: crypto.randomUUID(), text: "False" }], correctOptionId: yes };
}

function newTyped(type: "text" | "numeric"): QuizQuestion {
  return { id: crypto.randomUUID(), prompt: "", type, options: [], ...(type === "text" ? { acceptedAnswers: [""] } : {}) };
}

// A small distance threshold on the pointer sensor keeps a plain click (in
// an input, on a delete button, etc.) from being swallowed as a drag — only
// an actual drag gesture on the handle starts one. Same pattern as the
// module/lesson drag sensors in the course builder page.
function useBlockDragSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

function ImageChoice<T extends string>({
  label,
  value,
  options,
  disabled,
  onPick,
}: {
  label: string;
  value: T;
  options: [T, string][];
  disabled: boolean;
  onPick: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="flex gap-1" role="group" aria-label={label}>
        {options.map(([key, text]) => (
          <Button key={key} type="button" size="sm" variant={value === key ? "default" : "outline"} aria-pressed={value === key} disabled={disabled} onClick={() => onPick(key)}>
            {text}
          </Button>
        ))}
      </div>
    </div>
  );
}

type SaveState = "saved" | "saving" | "failed";

// Every field in this editor saves itself when it loses focus. This bar makes that visible and
// gives a Save button that does the same on demand: clicking it moves focus off the field being
// edited, which triggers that field's save.
function EditorBreadcrumb({
  courseTitle,
  courseId,
  lessonTitle,
  saveState,
}: {
  courseTitle: string;
  courseId: string;
  lessonTitle: string;
  saveState: SaveState;
}) {
  return (
    <BuilderHeaderBar>
      <BuilderBreadcrumb trail={[{ label: courseTitle, href: `/admin/courses/${courseId}` }, { label: lessonTitle }]} />
      <div className="flex-1" />
      <span
        role="status"
        className={cn("text-xs", saveState === "failed" ? "text-destructive" : "text-muted-foreground")}
      >
        {saveState === "saving" ? "Saving…" : saveState === "failed" ? "Not saved" : "All changes saved"}
      </span>
      <Button
        type="button"
        size="sm"
        disabled={saveState === "saving"}
        onClick={() => (document.activeElement as HTMLElement | null)?.blur()}
      >
        <Save />
        Save
      </Button>
    </BuilderHeaderBar>
  );
}

function BlockPicker({ busy, onAdd }: { busy: boolean; onAdd: (type: LessonContentType) => void }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {CONTENT_TYPES.map((type) => {
        const Icon = CONTENT_TYPE_ICON[type];
        return (
          <button
            key={type}
            type="button"
            disabled={busy}
            onClick={() => onAdd(type)}
            className="flex items-start gap-3 rounded-lg border border-border bg-background p-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-50"
          >
            <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md", CONTENT_TYPE_TINT[type])}>
              <Icon className="size-4" />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-medium text-foreground">{CONTENT_TYPE_LABEL[type]}</span>
              <span className="text-xs text-muted-foreground">{CONTENT_TYPE_DESCRIPTION[type]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function QuizEditor({
  questions,
  onChange,
  busy,
  images,
}: {
  questions: QuizQuestion[];
  onChange: (questions: QuizQuestion[]) => void;
  busy: boolean;
  images: LessonImage[];
}) {
  function updateQuestion(id: string, patch: Partial<QuizQuestion>) {
    onChange(questions.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  }

  function updateQuestionType(id: string, type: QuizQuestionType) {
    onChange(
      questions.map((q) => {
        if (q.id !== id) return q;
        if (type === "multiple") {
          return { ...q, type, correctOptionIds: q.correctOptionId ? [q.correctOptionId] : [], correctOptionId: undefined };
        }
        return { ...q, type, correctOptionId: q.correctOptionIds?.[0] ?? q.options[0]?.id, correctOptionIds: undefined };
      }),
    );
  }

  function toggleCorrectOption(questionId: string, optionId: string) {
    onChange(
      questions.map((q) => {
        if (q.id !== questionId) return q;
        if (q.type === "multiple") {
          const set = new Set(q.correctOptionIds ?? []);
          if (set.has(optionId)) set.delete(optionId);
          else set.add(optionId);
          return { ...q, correctOptionIds: [...set] };
        }
        return { ...q, correctOptionId: optionId };
      }),
    );
  }

  function updateOption(questionId: string, optionId: string, text: string) {
    onChange(
      questions.map((q) =>
        q.id !== questionId
          ? q
          : { ...q, options: q.options.map((o) => (o.id === optionId ? { ...o, text } : o)) },
      ),
    );
  }

  function addOption(questionId: string) {
    onChange(
      questions.map((q) =>
        q.id !== questionId ? q : { ...q, options: [...q.options, { id: crypto.randomUUID(), text: "" }] },
      ),
    );
  }

  function removeOption(questionId: string, optionId: string) {
    onChange(
      questions.map((q) => {
        if (q.id !== questionId) return q;
        const options = q.options.filter((o) => o.id !== optionId);
        if (q.type === "multiple") {
          return { ...q, options, correctOptionIds: (q.correctOptionIds ?? []).filter((id) => id !== optionId) };
        }
        const correctOptionId = q.correctOptionId === optionId ? options[0]?.id : q.correctOptionId;
        return { ...q, options, correctOptionId };
      }),
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {questions.map((question, qIndex) => {
        const isMultiple = question.type === "multiple";
        const typed = question.type === "text" || question.type === "numeric" || isCompound(question);
        return (
          <div key={question.id} className="rounded-md border border-border p-3">
            <div className="flex items-center gap-2">
              <Input
                placeholder={`Question ${qIndex + 1}`}
                value={question.prompt}
                onChange={(e) => updateQuestion(question.id, promptPatch(question, e.target.value))}
                disabled={busy}
                className="flex-1"
              />
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={busy}
                aria-label="Delete question"
                onClick={() => onChange(questions.filter((q) => q.id !== question.id))}
              >
                <Trash2 />
              </Button>
            </div>

            {isCompound(question) && <CompoundQuestionFields question={question} busy={busy} images={images} update={(patch) => updateQuestion(question.id, patch)} />}

            {question.type === "text" && (
              <div className="mt-2 flex flex-col gap-1.5">
                <Label htmlFor={`accepted-${question.id}`}>Accepted answers (separate with ;)</Label>
                <Input
                  id={`accepted-${question.id}`}
                  value={(question.acceptedAnswers ?? []).join("; ")}
                  onChange={(e) => updateQuestion(question.id, { acceptedAnswers: e.target.value.split(";").map((a) => a.trimStart()) })}
                  disabled={busy}
                  placeholder="112; one one two"
                />
                <p className="text-xs text-muted-foreground">Capitals and extra spaces are ignored.</p>
              </div>
            )}

            {question.type === "numeric" && (
              <div className="mt-2 flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`number-${question.id}`}>Correct number</Label>
                  <Input
                    id={`number-${question.id}`}
                    inputMode="decimal"
                    defaultValue={question.numericAnswer ?? ""}
                    onChange={(e) => {
                      const n = Number(e.target.value.replace(",", "."));
                      updateQuestion(question.id, { numericAnswer: e.target.value.trim() !== "" && Number.isFinite(n) ? n : undefined });
                    }}
                    disabled={busy}
                    className="w-32"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`tolerance-${question.id}`}>Allowed difference</Label>
                  <Input
                    id={`tolerance-${question.id}`}
                    inputMode="decimal"
                    defaultValue={question.tolerance ?? ""}
                    placeholder="0"
                    onChange={(e) => {
                      const n = Number(e.target.value.replace(",", "."));
                      updateQuestion(question.id, { tolerance: e.target.value.trim() !== "" && Number.isFinite(n) && n > 0 ? n : undefined });
                    }}
                    disabled={busy}
                    className="w-32"
                  />
                </div>
              </div>
            )}

            {!typed && <div className="mt-2 flex items-center gap-1">
              <Button
                type="button"
                variant={isMultiple ? "ghost" : "secondary"}
                size="xs"
                disabled={busy}
                onClick={() => updateQuestionType(question.id, "single")}
              >
                Single answer
              </Button>
              <Button
                type="button"
                variant={isMultiple ? "secondary" : "ghost"}
                size="xs"
                disabled={busy}
                onClick={() => updateQuestionType(question.id, "multiple")}
              >
                Multiple answers
              </Button>
            </div>}

            {!typed && <div className="mt-2 flex flex-col gap-1.5">
              {question.options.map((option) => {
                const isCorrect = isMultiple
                  ? (question.correctOptionIds ?? []).includes(option.id)
                  : question.correctOptionId === option.id;
                return (
                  <div key={option.id} className="flex items-center gap-2">
                    <input
                      type={isMultiple ? "checkbox" : "radio"}
                      name={`correct-${question.id}`}
                      checked={isCorrect}
                      onChange={() => toggleCorrectOption(question.id, option.id)}
                      disabled={busy}
                      className="accent-primary"
                      aria-label="Mark as correct answer"
                    />
                    <Input
                      placeholder="Option text"
                      value={option.text}
                      onChange={(e) => updateOption(question.id, option.id, e.target.value)}
                      disabled={busy}
                      className="flex-1"
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={busy || question.options.length <= 2}
                      aria-label="Remove option"
                      onClick={() => removeOption(question.id, option.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                );
              })}
              <Button
                variant="secondary"
                size="sm"
                className="mt-1 w-fit"
                disabled={busy}
                onClick={() => addOption(question.id)}
              >
                <Plus />
                Add option
              </Button>
            </div>}
          </div>
        );
      })}

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newQuestion()])}>
          <Plus />
          Add question
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newTrueFalse()])}>
          <Plus />
          True / false
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newTyped("text")])}>
          <Plus />
          Fill in
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newTyped("numeric")])}>
          <Plus />
          Number
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newFillBlank()])}>
          <Plus />
          Fill blanks
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newMatch()])}>
          <Plus />
          Matching
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newOrder()])}>
          <Plus />
          Ordering
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newMarkWords()])}>
          <Plus />
          Mark words
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newHotspot(images[0]?.id)])}>
          <Plus />
          Find the spot
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newSurvey()])}>
          <Plus />
          Survey
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newEssay()])}>
          <Plus />
          Essay
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => onChange([...questions, newPersonality()])}>
          <Plus />
          Personality
        </Button>
      </div>
    </div>
  );
}

function BlockCard({
  moduleId,
  lessonId,
  block,
  busy,
  run,
  images,
  aiAllowed,
}: {
  moduleId: string;
  lessonId: string;
  block: LessonBlock;
  busy: boolean;
  run: (action: () => Promise<unknown>) => Promise<void>;
  images: LessonImage[];
  aiAllowed: boolean;
}) {
  const { authFetch, authUpload } = useAuth();
  const [contentUrl, setContentUrl] = useState(block.contentUrl ?? "");
  const [alt, setAlt] = useState(imageOptions(block).alt);
  const [caption, setCaption] = useState(imageOptions(block).caption);
  const [body, setBody] = useState(textBody(block));
  const [ackText, setAckText] = useState(textExtras(block).text ? String(textExtras(block).text) : "");
  const [minSeconds, setMinSeconds] = useState(String(textMinSeconds(block) || ""));
  const [interactive, setInteractive] = useState<InteractiveContent>(interactiveContent(block));
  const [hotspots, setHotspots] = useState<Hotspot[]>(imageHotspots(block));
  const initialQuiz = quizContent(block);
  const [questions, setQuestions] = useState<QuizQuestion[]>(initialQuiz.questions);
  const [scenario, setScenario] = useState(typeof textExtras(block).scenario === "string" ? String(textExtras(block).scenario) : "");
  const [passingScorePct, setPassingScorePct] = useState(initialQuiz.passingScorePct);
  const [maxAttempts, setMaxAttempts] = useState(initialQuiz.maxAttempts);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const Icon = CONTENT_TYPE_ICON[block.type];

  // Resync when this same block's fields change server-side (e.g. after an
  // upload or a reload) — deliberately scoped to these fields, not `block`
  // itself, which would re-run on every reload and clobber in-progress edits.
  useEffect(() => {
    setContentUrl(block.contentUrl ?? "");
    setAlt(imageOptions(block).alt);
    setCaption(imageOptions(block).caption);
    setBody(textBody(block));
    setMinSeconds(String(textMinSeconds(block) || ""));
    setAckText(textExtras(block).text ? String(textExtras(block).text) : "");
    setInteractive(interactiveContent(block));
    setHotspots(imageHotspots(block));
    const q = quizContent(block);
    setQuestions(q.questions);
    setPassingScorePct(q.passingScorePct);
    setMaxAttempts(q.maxAttempts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block.contentUrl, block.contentJson]);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  function saveBody(nextBody: string) {
    if (nextBody !== textBody(block))
      run(() =>
        authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}`, {
          method: "PATCH",
          // Editing a part the document did not back counts as checking it, so the warning goes away.
          body: { contentJson: { ...withoutKey(textExtras(block), "unsourced"), body: nextBody } },
        }),
      );
  }

  // Image options sit in contentJson next to the file. Spread the old value so nothing else is lost.
  function saveImageOptions(patch: Partial<ImageOptions>) {
    const next = { ...imageOptions(block), ...patch };
    const current = imageOptions(block);
    if (next.alt === current.alt && next.caption === current.caption && next.align === current.align && next.size === current.size && next.layout === current.layout) return;
    run(() =>
      authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}`, {
        method: "PATCH",
        body: { contentJson: { ...textExtras(block), ...next } },
      }),
    );
  }

  // Pins with no title are not saved. Everything else in contentJson stays.
  function saveHotspots() {
    const next = hotspots.filter((h) => h.title.trim() || h.body.trim());
    if (JSON.stringify(next) === JSON.stringify(imageHotspots(block))) return;
    run(() =>
      authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}`, {
        method: "PATCH",
        body: { contentJson: { ...textExtras(block), hotspots: next } },
      }),
    );
  }

  function saveInteractive(next: InteractiveContent = interactive) {
    if (JSON.stringify(next) === JSON.stringify(interactiveContent(block))) return;
    run(() => authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}`, { method: "PATCH", body: { contentJson: next } }));
  }

  function saveAckText() {
    if (ackText.trim() !== String(textExtras(block).text ?? "").trim())
      run(() => authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}`, { method: "PATCH", body: { contentJson: { text: ackText.trim() } } }));
  }

  // Minimum time on this block, in seconds. Empty or 0 removes the rule.
  function saveMinSeconds() {
    const next = minSeconds.trim() === "" ? 0 : Math.floor(Number(minSeconds));
    if (!Number.isFinite(next) || next < 0 || next > 3600) return setMinSeconds(String(textMinSeconds(block) || ""));
    if (next === textMinSeconds(block)) return;
    const rest = textExtras(block);
    delete rest.minSeconds;
    run(() =>
      authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}`, {
        method: "PATCH",
        body: { contentJson: { ...rest, body, ...(next > 0 ? { minSeconds: next } : {}) } },
      }),
    );
  }

  function saveContentUrl() {
    if (contentUrl !== (block.contentUrl ?? ""))
      run(() =>
        authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}`, {
          method: "PATCH",
          body: { contentUrl: contentUrl || undefined },
        }),
      );
  }

  function saveQuiz() {
    const current = quizContent(block);
    const storyBefore = typeof textExtras(block).scenario === "string" ? String(textExtras(block).scenario) : "";
    if (block.type === "practice" && scenario !== storyBefore) {
      run(() => authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}`, { method: "PATCH", body: { contentJson: { ...(scenario.trim() ? { scenario: scenario.trim() } : {}), questions } } }));
      return;
    }
    if (JSON.stringify(questions) === JSON.stringify(current.questions) && passingScorePct === current.passingScorePct && maxAttempts === current.maxAttempts) {
      return;
    }
    run(() =>
      authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}`, {
        method: "PATCH",
        body: { contentJson: block.type === "practice" ? { ...(scenario.trim() ? { scenario: scenario.trim() } : {}), questions } : { questions, passingScorePct, ...(maxAttempts > 0 ? { maxAttempts } : {}) } },
      }),
    );
  }

  function uploadContent(file: File) {
    run(() => authUpload(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}/content`, file)).finally(() => {
      if (fileInputRef.current) fileInputRef.current.value = "";
    });
  }

  return (
    <div ref={setNodeRef} style={style} className={cn(isDragging && "opacity-60")}>
      <Card className="gap-0 py-0">
        <div className="flex items-center gap-2 border-b border-border p-3">
          <button
            type="button"
            aria-label="Reorder block"
            disabled={busy}
            className="touch-none text-muted-foreground/60 hover:text-muted-foreground active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
          <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-md", CONTENT_TYPE_TINT[block.type])}>
            <Icon className="size-3.5" />
          </span>
          <span className="text-sm font-medium text-foreground">{CONTENT_TYPE_LABEL[block.type]}</span>
          <div className="flex-1" />
          {aiAllowed && (block.type === "interactive" || block.type === "quiz" || block.type === "practice" || (block.type === "text" && textExtras(block).variant !== "cards" && textExtras(block).variant !== "steps")) && (
            <RegenerateButton
              compact
              changes={BLOCK_CHANGES}
              title="Regenerate this block"
              warning="The AI writes this block again from the rest of the lesson. What it holds now is replaced, and kept under Earlier versions."
              disabled={busy}
              onRegenerate={(instruction) => run(() => authFetch(`/ai/blocks/${block.id}/regenerate`, { method: "POST", body: { instruction } }))}
            />
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={busy}
            aria-label="Delete block"
            onClick={() => run(() => authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}`, { method: "DELETE" }))}
          >
            <Trash2 />
          </Button>
        </div>

        <div className="p-4">
          {block.type === "text" && (
            <div className="flex flex-col gap-3">
              <RichTextEditor
                value={body}
                disabled={busy}
                onBlurContent={(html) => {
                  setBody(html);
                  saveBody(html);
                }}
              />
              <SourceNote extras={textExtras(block)} />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`min-seconds-${block.id}`}>Minimum time (seconds, 0 = none)</Label>
                <Input id={`min-seconds-${block.id}`} inputMode="numeric" className="w-40" placeholder="0" value={minSeconds} disabled={busy} onChange={(e) => setMinSeconds(e.target.value)} onBlur={saveMinSeconds} />
                <p className="text-xs text-muted-foreground">Learners can finish the lesson only after this much time has passed since they opened it.</p>
              </div>
            </div>
          )}

          {block.type === "practice" && (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-muted-foreground">Learners see if they are right at once and can try again. Practice is not scored and never blocks the lesson.</p>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`scenario-${block.id}`}>Story (optional)</Label>
                <Textarea id={`scenario-${block.id}`} rows={3} placeholder="A named person at work who faces a choice. The first question is what they should do." value={scenario} disabled={busy} onChange={(e) => setScenario(e.target.value)} onBlur={saveQuiz} />
              </div>
              <div onBlur={saveQuiz}>
                <Label className="mb-2">Questions</Label>
                <QuizEditor questions={questions} onChange={setQuestions} busy={busy} images={images} />
              </div>
            </div>
          )}

          {block.type === "quiz" && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`passing-score-${block.id}`}>Passing score (%)</Label>
                <Input
                  id={`passing-score-${block.id}`}
                  type="number"
                  min={0}
                  max={100}
                  value={passingScorePct}
                  onChange={(e) => setPassingScorePct(Number(e.target.value))}
                  onBlur={saveQuiz}
                  disabled={busy}
                  className="w-28"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`max-attempts-${block.id}`}>Attempts allowed (0 = unlimited)</Label>
                <Input
                  id={`max-attempts-${block.id}`}
                  type="number"
                  min={0}
                  step={1}
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(Math.max(0, Math.floor(Number(e.target.value)) || 0))}
                  onBlur={saveQuiz}
                  disabled={busy}
                  className="w-28"
                />
              </div>
              <div onBlur={saveQuiz}>
                <Label className="mb-2">Questions</Label>
                <QuizEditor questions={questions} onChange={setQuestions} busy={busy} images={images} />
              </div>
            </div>
          )}

          {(block.type === "image" || block.type === "video" || block.type === "audio") && (
            <div className="flex flex-col gap-2">
              {block.contentKey ? (
                <ProtectedMedia
                  type={block.type}
                  src={`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}/content`}
                  className={block.type === "image" ? "max-h-64 w-auto max-w-full object-contain" : "h-48 w-full"}
                />
              ) : block.type === "image" && imagePlaceholder(block) ? (
                <ImagePlaceholder placeholder={imagePlaceholder(block)!} caption={imageOptions(block).caption} hint="Upload or find a picture below. It replaces this box and learners only see it once it is there." />
              ) : (
                <p className="text-xs text-muted-foreground">No {block.type} uploaded yet.</p>
              )}
              <div className="flex items-center gap-2">
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept={`${block.type}/*`}
                  disabled={busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadContent(file);
                  }}
                />
                <Upload className="size-4 shrink-0 text-muted-foreground" />
              </div>
              {block.type === "image" && (
                <FindPictureButton
                  query={imageOptions(block).caption || imagePlaceholder(block)?.brief || alt}
                  wide={imageOptions(block).layout === "top"}
                  disabled={busy}
                  onPick={(id) => run(() => authFetch(`/images/pick`, { method: "POST", body: { id, moduleId, lessonId, blockId: block.id } }))}
                />
              )}
              {block.type === "image" && block.contentKey && (
                <div className="mt-2 flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`alt-${block.id}`}>Alt text (what the image shows, for screen readers)</Label>
                    <Input id={`alt-${block.id}`} value={alt} disabled={busy} onChange={(e) => setAlt(e.target.value)} onBlur={() => saveImageOptions({ alt: alt.trim() })} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`caption-${block.id}`}>Caption</Label>
                    <Input id={`caption-${block.id}`} value={caption} disabled={busy} onChange={(e) => setCaption(e.target.value)} onBlur={() => saveImageOptions({ caption: caption.trim() })} />
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-2">
                    <ImageChoice label="Layout" value={imageOptions(block).layout} disabled={busy} options={[["top", "Above text"], ["left", "Left of text"], ["right", "Right of text"]]} onPick={(layout) => saveImageOptions({ layout })} />
                    <ImageChoice label="Size" value={imageOptions(block).size} disabled={busy} options={[["small", "Small"], ["medium", "Medium"], ["full", "Full width"]]} onPick={(size) => saveImageOptions({ size })} />
                    <ImageChoice label="Position" value={imageOptions(block).align} disabled={busy} options={[["left", "Left"], ["center", "Center"], ["right", "Right"]]} onPick={(align) => saveImageOptions({ align })} />
                  </div>
                </div>
              )}
              {block.type === "image" && block.contentKey && (
                <div onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && saveHotspots()}>
                  <HotspotEditor src={`/modules/${moduleId}/lessons/${lessonId}/blocks/${block.id}/content`} hotspots={hotspots} busy={busy} onChange={setHotspots} />
                </div>
              )}
            </div>
          )}

          {block.type === "interactive" && (
            <div onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && saveInteractive()}>
              <InteractiveEditor
                content={interactive}
                busy={busy}
                onChange={(next) => {
                  setInteractive(next);
                  // Switching kind saves at once, since no field gets focus first.
                  if (next.kind !== interactive.kind) saveInteractive(next);
                }}
              />
            </div>
          )}

          {block.type === "acknowledgement" && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`ack-text-${block.id}`}>Statement the learner confirms</Label>
              <Textarea
                id={`ack-text-${block.id}`}
                value={ackText}
                onChange={(e) => setAckText(e.target.value)}
                onBlur={saveAckText}
                disabled={busy}
                rows={3}
                placeholder="I have read and understood the company rules."
              />
              <p className="text-xs text-muted-foreground">The lesson cannot be finished until the learner confirms. Leave it empty to turn the rule off.</p>
            </div>
          )}

          {(block.type === "file" || block.type === "embed") && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`content-url-${block.id}`}>{block.type === "embed" ? "Embed address (YouTube or Vimeo, https)" : "Content URL"}</Label>
              <Input
                id={`content-url-${block.id}`}
                value={contentUrl}
                onChange={(e) => setContentUrl(e.target.value)}
                onBlur={saveContentUrl}
                disabled={busy}
                placeholder="https://…"
              />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

function EditorContent({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const { authFetch } = useAuth();
  const blockDragSensors = useBlockDragSensors();
  const [course, setCourse] = useState<CourseWithModules | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [title, setTitle] = useState("");

  const load = useCallback(() => {
    return authFetch<CourseWithModules>(`/courses/${courseId}`)
      .then((data) => setCourse(data))
      .catch(() => setError("Couldn't load this course."));
  }, [authFetch, courseId]);

  useEffect(() => {
    load();
  }, [load]);

  const moduleAndLesson = course
    ? course.modules
        .map((m) => ({ module: m, lesson: m.lessons.find((l) => l.id === lessonId) }))
        .find((entry) => entry.lesson)
    : undefined;
  const lesson = moduleAndLesson?.lesson;

  useEffect(() => {
    if (lesson) setTitle(lesson.title);
    // Only re-fires when the server title itself changes, never while the
    // user is mid-edit here — see the identical pattern in LessonRow on the
    // course builder page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.title]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setSaveState("saving");
    setError(null);
    try {
      await action();
      await load();
      setSaveState("saved");
    } catch (err) {
      setSaveState("failed");
      setError(err instanceof ApiError ? err.message : "That action failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (error && !course) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <Link href={`/admin/courses/${courseId}`} className="text-sm text-primary hover:underline">
            Back to course
          </Link>
        </div>
    );
  }

  if (!course) {
    return (
        <div className="flex flex-1 flex-col">
          <div className="flex h-16 items-center border-b border-border px-6">
            <div className="h-5 w-48 skeleton rounded" />
          </div>
          <div className="mx-auto w-full max-w-2xl flex-1 space-y-4 px-6 py-10">
            <div className="h-24 skeleton rounded-xl" />
            <div className="h-40 skeleton rounded-xl" />
          </div>
        </div>
    );
  }

  if (course.learnerStartedAt) return <CourseBlocked course={course} />;

  if (!lesson || !moduleAndLesson) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-sm text-muted-foreground">This lesson doesn&rsquo;t exist, or was deleted.</p>
          <Link href={`/admin/courses/${courseId}`} className="text-sm text-primary hover:underline">
            Back to course
          </Link>
        </div>
    );
  }

  const moduleId = moduleAndLesson.module.id;
  const blocks = [...lesson.blocks].sort((a, b) => a.sortOrder - b.sortOrder);

  function saveTitle() {
    if (lesson && title !== lesson.title)
      run(() => authFetch(`/modules/${moduleId}/lessons/${lessonId}`, { method: "PATCH", body: { title } }));
  }

  async function addBlock(type: LessonContentType, contentJson?: unknown) {
    await run(() =>
      authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks`, {
        method: "POST",
        body: { type, sortOrder: blocks.length, ...(contentJson ? { contentJson } : {}) },
      }),
    );
  }

  function handleBlockDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = blocks.findIndex((b) => b.id === active.id);
    const newIndex = blocks.findIndex((b) => b.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const order = arrayMove(blocks, oldIndex, newIndex).map((b) => b.id);
    run(() => authFetch(`/modules/${moduleId}/lessons/${lessonId}/blocks/reorder`, { method: "PATCH", body: { order } }));
  }

  return (
      <div className="flex flex-1 flex-col">
        <EditorBreadcrumb courseTitle={course.title} courseId={courseId} lessonTitle={lesson.title} saveState={saveState} />
        <div className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            disabled={busy}
            className="h-auto border-none px-0 font-display text-2xl font-bold tracking-tight text-foreground shadow-none focus-visible:ring-0 dark:bg-transparent"
          />
          <div className="mt-1 flex items-center gap-3">
            <Badge variant="secondary">
              {blocks.length === 0 ? "No content yet" : `${blocks.length} block${blocks.length === 1 ? "" : "s"}`}
            </Badge>
            {!blocks.some((b) => b.type === "quiz") && <LessonHistory moduleId={moduleId} lessonId={lessonId} disabled={busy} onRestored={load} />}
            {course.status === "draft" && !blocks.some((b) => b.type === "quiz") && (
              <RegenerateButton
                title="Regenerate lesson"
                changes={LESSON_CHANGES}
                warning="The AI writes the whole lesson again with all its blocks. The blocks you have now are replaced, and kept under Earlier versions."
                disabled={busy}
                onRegenerate={(instruction) => run(() => authFetch(`/ai/lessons/${lessonId}/regenerate`, { method: "POST", body: { instruction } }))}
              />
            )}
          </div>

          {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

          <div className="mt-6 flex flex-col gap-4">
            {blocks.length > 0 && (
              <DndContext collisionDetection={closestCenter} sensors={blockDragSensors} onDragEnd={handleBlockDragEnd}>
                <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
                  <div className="flex flex-col gap-4">
                    {blocks.map((block) => (
                      <BlockCard key={block.id} moduleId={moduleId} lessonId={lessonId} block={block} busy={busy} run={run} aiAllowed={course.status === "draft"} images={blocks.filter((b) => b.type === "image" && b.contentKey).map((b, i) => ({ id: b.id, label: `Picture ${i + 1}${imageOptions(b).caption ? `: ${imageOptions(b).caption}` : ""}`, src: `/modules/${moduleId}/lessons/${lessonId}/blocks/${b.id}/content` }))} />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}

            <div>
              {blocks.length === 0 ? (
                <p className="mb-2 text-sm text-muted-foreground">This lesson is empty. Add some content to get started.</p>
              ) : (
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Add content</p>
              )}
              <BlockPicker busy={busy} onAdd={addBlock} />
              <Button type="button" variant="outline" size="sm" className="mt-2" disabled={busy} onClick={() => addBlock("text", { variant: "continue" })}>
                Add a page break
              </Button>
              <p className="mt-1 text-xs text-muted-foreground">A lesson already splits into steps at each new heading, practice and example. Add a break to start a new step anywhere else.</p>
            </div>
          </div>
        </div>
      </div>
  );
}

function NoAccess() {
  return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm font-medium text-foreground">This page is for admins and managers</p>
        <Link href="/courses" className="text-sm text-primary hover:underline">
          Go to my courses
        </Link>
      </div>
  );
}

export default function LessonEditorPage() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  return (
    <RequireAuth>
      <RoleGate courseId={courseId} lessonId={lessonId} />
    </RequireAuth>
  );
}

function RoleGate({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const { user } = useAuth();
  return isManagerOrAdmin(user) ? <EditorContent courseId={courseId} lessonId={lessonId} /> : <NoAccess />;
}
