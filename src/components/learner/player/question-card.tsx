"use client";

import { Check } from "lucide-react";
import type { QuizAnswer, QuizQuestion } from "@/types/shared";
import type { QuizAnswerFeedback } from "@/types/proposed";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EssayInput, HotspotInput, ListQuestionInput, isListQuestion, isUngraded, listHint, listOf } from "./question-inputs";
import { cn } from "@/lib/utils";

// One question with its answer inputs and, once it was checked, the feedback. The quiz shows one of these
// at a time and a practice block shows a stack of them, so both look and answer the same way.

function OptionRow({
  option,
  multiple,
  selected,
  locked,
  correct,
  wrong,
  onToggle,
}: {
  option: QuizQuestion["options"][number];
  multiple: boolean;
  selected: boolean;
  locked: boolean;
  correct: boolean;
  wrong: boolean;
  onToggle: () => void;
}) {
  return (
    <label
      className={cn(
        "flex items-center gap-3 rounded-[10px] border px-4 py-3.5 text-[15px] text-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
        locked ? "cursor-default" : "cursor-pointer hover:bg-accent",
        correct ? "border-2 border-success bg-success-tint font-bold" : wrong ? "border-2 border-destructive bg-destructive-tint font-bold" : selected ? "border-2 border-primary bg-primary-tint font-semibold" : "border-border bg-background font-medium",
      )}
    >
      <input type={multiple ? "checkbox" : "radio"} className="sr-only" checked={selected} disabled={locked} onChange={onToggle} />
      <span
        aria-hidden
        className={cn(
          "flex size-5 shrink-0 items-center justify-center border-2",
          multiple ? "rounded-md" : "rounded-full",
          correct ? "border-success bg-success text-primary-foreground" : wrong ? "border-destructive bg-destructive text-white" : selected ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card",
        )}
      >
        {(selected || correct) && <Check className="size-3" strokeWidth={3} />}
      </span>
      <span className="flex-1">{option.text}</span>
      {correct && <Badge className="h-6 bg-success px-3 text-xs font-semibold text-primary-foreground">Correct</Badge>}
      {wrong && <Badge className="h-6 bg-destructive px-3 text-xs font-semibold text-white">Not quite</Badge>}
    </label>
  );
}

export function QuestionCard({
  question,
  value,
  onChange,
  feedback: fb,
  checked,
  hotspotSrc,
  onEnter,
}: {
  question: QuizQuestion;
  value: QuizAnswer | undefined;
  onChange: (next: QuizAnswer) => void;
  // Null means the server had no feedback for this question. Undefined means it was not checked yet.
  feedback: QuizAnswerFeedback | null | undefined;
  checked: boolean;
  hotspotSrc: string;
  onEnter?: () => void;
}) {
  const multiple = question.type === "multiple";
  const selected = Array.isArray(value) ? value : value ? [value] : [];
  const typed = question.type === "text" || question.type === "numeric";
  const typedAnswer = typeof value === "string" ? value : "";
  const listed = isListQuestion(question);
  const ungraded = isUngraded(question);
  const essay = question.type === "essay";
  const hotspot = question.type === "hotspot";

  function toggle(optionId: string) {
    if (checked) return;
    onChange(multiple ? (selected.includes(optionId) ? selected.filter((id) => id !== optionId) : [...selected, optionId]) : optionId);
  }

  return (
    <>
      <section className="flex flex-col gap-3.5 rounded-[14px] border border-border bg-card px-5 py-5 sm:px-6">
        <h2 className="text-xl leading-snug font-extrabold text-foreground">{question.prompt}</h2>
        <p className="text-xs font-medium text-muted-foreground">
          {essay ? "Write your answer. It is saved for your manager and not scored." : ungraded ? "There is no right or wrong answer." : hotspot ? "Click the picture where the answer is." : listed ? listHint(question) : question.type === "text" ? "Type your answer." : question.type === "numeric" ? "Type a number." : multiple ? "Select all that apply." : "Select one answer."}
        </p>
        {listed && <ListQuestionInput question={question} value={listOf(question, value)} onChange={(next) => !checked && onChange(next)} locked={checked} correct={fb ? fb.correct : null} />}
        {essay && <EssayInput value={typedAnswer} onChange={onChange} />}
        {hotspot && question.imageBlockId && <HotspotInput src={hotspotSrc} value={typedAnswer} locked={checked} regions={fb?.regions} onChange={onChange} />}
        {typed && (
          <Input
            aria-label="Your answer"
            inputMode={question.type === "numeric" ? "decimal" : "text"}
            autoComplete="off"
            maxLength={200}
            value={typedAnswer}
            disabled={checked}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onEnter?.()}
            className={cn(fb && (fb.correct ? "border-success" : "border-destructive"))}
          />
        )}
        {!typed && !listed && !essay && !hotspot &&
          question.options.map((option) => {
            const isSel = selected.includes(option.id);
            const isCorrect = !!fb && fb.correctOptionIds.includes(option.id);
            return <OptionRow key={option.id} option={option} multiple={multiple} selected={isSel} locked={checked} correct={isCorrect} wrong={!!fb && isSel && !isCorrect} onToggle={() => toggle(option.id)} />;
          })}
      </section>
      {fb && (
        <div role="status" className={cn("flex flex-col gap-1 rounded-xl px-4.5 py-3.5", fb.correct ? "bg-success-tint text-success" : "bg-destructive-tint text-destructive")}>
          <p className="text-sm font-extrabold">{fb.correct ? "Correct." : "Not quite."}</p>
          {!fb.correct && !hotspot && (typed || listed) && fb.correctAnswerText && fb.correctAnswerText.length > 0 && <p className="text-[13px] font-medium">Correct answer: {fb.correctAnswerText.join(listed ? "; " : ", ")}</p>}
          {fb.explanation && <p className="text-[13px] leading-normal font-medium">{fb.explanation}</p>}
        </div>
      )}
    </>
  );
}
