"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import type { Lesson, LessonBlock, QuizAnswer, QuizQuestion, QuizSubmitResult } from "@/types/shared";
import type { LessonMeta, QuizAnswerFeedback, QuizSubmitResultDetail } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProgressRing } from "@/components/ui/progress-ring";
import { LessonHeader, type LessonChip } from "./parts";
import { EssayInput, HotspotInput, ListQuestionInput, isListAnswered, isListQuestion, isUngraded, listHint, listOf } from "./question-inputs";
import { cn } from "@/lib/utils";

// Figma "Knowledge check" (14:113) and "Knowledge check result" (14:269): one question at a time with feedback
// right after each answer, then a result page with a score ring, result by topic and the questions to review.
// Per-question feedback needs the proposed quiz-answer route; without it the quiz just moves on.

function quizContent(block: LessonBlock): { questions: QuizQuestion[]; passingScorePct?: number } {
  const json = block.contentJson;
  if (json && typeof json === "object" && "questions" in json && Array.isArray(json.questions)) {
    const pass = "passingScorePct" in json && typeof json.passingScorePct === "number" ? json.passingScorePct : undefined;
    return { questions: json.questions as QuizQuestion[], passingScorePct: pass };
  }
  return { questions: [] };
}

const asList = (a: QuizAnswer | undefined) => (Array.isArray(a) ? a : a ? [a] : []);
const isDetail = (r: QuizSubmitResult): r is QuizSubmitResultDetail => "byTopic" in r;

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

export function QuizLesson({
  enrollmentId,
  lesson,
  block,
  meta,
  crumbs,
  introBlocks,
  alreadyPassed,
  nextLabel,
  onPassed,
  onNext,
}: {
  enrollmentId: string;
  lesson: Lesson;
  block: LessonBlock;
  meta: LessonMeta | undefined;
  crumbs: string;
  introBlocks: React.ReactNode;
  alreadyPassed: boolean;
  nextLabel: string;
  onPassed: () => Promise<void>;
  onNext: () => void;
}) {
  const { authFetch } = useAuth();
  const { questions, passingScorePct } = quizContent(block);
  const info = meta?.quiz ?? { questionCount: questions.length, passMarkPct: passingScorePct ?? 0, attempt: 1, maxAttempts: 0, timed: false };

  const [phase, setPhase] = useState<"answering" | "result" | "done">(alreadyPassed ? "done" : "answering");
  const [attempt, setAttempt] = useState(info.attempt);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, QuizAnswer>>({});
  // A question is "checked" once it has an entry; null means the server has no per-question feedback.
  const [feedback, setFeedback] = useState<Record<string, QuizAnswerFeedback | null>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  // Out of attempts: known from the server on load, or learned when a submit is refused.
  const [locked, setLocked] = useState(!alreadyPassed && !!info.exhausted);

  const base = `/enrollments/${enrollmentId}/lessons/${lesson.id}/blocks/${block.id}`;
  const chips: LessonChip[] = [
    { label: `Quiz · ${info.questionCount} questions`, tone: "outline" },
    ...(info.passMarkPct > 0 ? [{ label: `Pass mark ${info.passMarkPct}%`, tone: "secondary" as const }] : []),
    { label: info.maxAttempts > 0 ? `Attempt ${attempt} of ${info.maxAttempts}` : `Attempt ${attempt}`, tone: "secondary" },
    { label: info.timed ? "Timed" : "Not timed", tone: "secondary" },
  ];
  const attemptsLeft = info.maxAttempts === 0 || attempt < info.maxAttempts;

  function retake() {
    setPhase("answering");
    setStep(0);
    setAnswers({});
    setFeedback({});
    setResult(null);
    setError(null);
    setAttempt((a) => a + 1);
  }

  async function submit(given: Record<string, QuizAnswer>) {
    // A question left as shown (an ordering the learner did not move) still counts as an answer.
    const final = { ...given };
    for (const q of questions) if (isListQuestion(q) && !(q.id in final)) final[q.id] = listOf(q, undefined);
    setBusy(true);
    setError(null);
    try {
      const r = await authFetch<QuizSubmitResult>(`${base}/quiz-submit`, { method: "POST", body: { answers: final } });
      setResult(r);
      setPhase("result");
      if (r.passed) await onPassed();
    } catch (err) {
      if (err instanceof ApiError && err.details.code === "attempts_exhausted") setLocked(true);
      else setError("Couldn't submit your answers. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (questions.length === 0) {
    return (
      <div className="flex flex-col gap-3.5">
        <LessonHeader crumbs={crumbs} title={lesson.title} />
        <p className="text-sm text-muted-foreground">This quiz has no questions yet.</p>
      </div>
    );
  }

  const actions = (left: React.ReactNode, right: React.ReactNode) => (
    <div className="mt-auto flex flex-col gap-5 pt-6">
      <div className="h-px bg-border" />
      <div className="flex flex-wrap items-center gap-3 pb-5">
        {left}
        <div className="flex-1" />
        {right}
      </div>
    </div>
  );

  // ── out of attempts ──
  if (locked && phase === "answering") {
    return (
      <div className="flex flex-1 flex-col gap-3.5">
        <LessonHeader crumbs={crumbs} title={lesson.title} chips={chips} />
        <div role="status" className="flex flex-col items-start gap-3 rounded-[14px] border border-border bg-card p-6">
          <Badge className="h-6 bg-warning px-3 text-xs font-semibold text-white">No attempts left</Badge>
          <p className="text-xl font-extrabold text-foreground">You have used all attempts for this quiz.</p>
          <p className="text-sm text-muted-foreground">Ask your manager for more attempts. When they have added them, reload this page and try again.</p>
        </div>
      </div>
    );
  }

  // ── already passed earlier this course (the score itself is not kept) ──
  if (phase === "done") {
    return (
      <div className="flex flex-1 flex-col gap-3.5">
        <LessonHeader crumbs={crumbs} title={lesson.title} chips={chips} />
        <div className="flex flex-col items-start gap-3 rounded-[14px] border border-border bg-card p-6">
          <Badge className="h-6 bg-success px-3 text-xs font-semibold text-primary-foreground">Passed</Badge>
          <p className="text-xl font-extrabold text-foreground">You passed this quiz.</p>
          <p className="text-sm text-muted-foreground">You can retake it to refresh your answers, or carry on with the course.</p>
          {attemptsLeft && (
            <Button variant="outline" onClick={retake}>
              Retake quiz
            </Button>
          )}
        </div>
        {actions(null, <Button onClick={onNext}>{nextLabel} ›</Button>)}
      </div>
    );
  }

  // ── result ──
  if (phase === "result" && result) {
    const detail = isDetail(result) ? result : null;
    const attemptNo = detail?.attemptNumber ?? attempt;
    const passed = result.passed;
    return (
      <div className="flex flex-1 flex-col gap-3.5">
        <LessonHeader crumbs={crumbs} title={`${lesson.title} result`} />
        <section className="flex flex-col items-center gap-6 rounded-[14px] border border-border bg-card px-7 py-6 sm:flex-row sm:gap-8">
          <ProgressRing value={result.scorePct} size={150} strokeWidth={14} trackClassName="stroke-secondary" arcClassName={passed ? "stroke-success" : "stroke-destructive"}>
            <span className="text-[39px] leading-none font-extrabold text-foreground">{result.scorePct}%</span>
            <span className="mt-1 text-xs font-semibold text-muted-foreground">
              {result.correctCount} of {result.totalCount}
            </span>
          </ProgressRing>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
            <Badge className={cn("h-6 px-3 text-xs font-semibold", passed ? "bg-success text-primary-foreground" : "bg-warning text-white")}>{passed ? "Passed" : "Not passed"}</Badge>
            <h2 className="text-[22px] leading-snug font-extrabold text-foreground">
              {result.totalCount === 0 ? "Thank you. Your answers were sent." : passed ? (attemptNo === 1 ? "Well done, you passed on your first attempt." : "Well done, you passed.") : "Not this time. Review and try again."}
            </h2>
            {detail?.outcome && (
              <p className="text-base font-bold text-foreground">
                Your result: <span className="text-primary">{detail.outcome}</span>
              </p>
            )}
            <p className={cn("text-sm leading-normal text-muted-foreground", result.totalCount === 0 && "hidden")}>
              You answered {result.correctCount} of {result.totalCount} questions correctly.
              {(detail?.passMarkPct ?? info.passMarkPct) > 0 && ` The pass mark is ${detail?.passMarkPct ?? info.passMarkPct}%.`}{" "}
              {passed ? "You can review your answers or continue with the next lesson." : attemptsLeft ? "Look at the questions below, then retake the quiz." : "You have used all attempts. Ask your manager for another."}
            </p>
            <div className="flex flex-wrap gap-3">
              {detail && detail.toReview.length > 0 && (
                <Button variant="outline" className="h-10" onClick={() => document.getElementById("quiz-review")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                  Review answers
                </Button>
              )}
              {attemptsLeft && (
                <Button variant={passed ? "ghost" : "default"} className="h-10" onClick={retake}>
                  Retake quiz
                </Button>
              )}
            </div>
          </div>
        </section>

        {detail && (detail.byTopic.length > 0 || detail.toReview.length > 0) && (
          <div className="grid items-start gap-6 md:grid-cols-2">
            {detail.byTopic.length > 0 && (
              <section className="flex flex-col gap-3.5 rounded-[14px] border border-border bg-card px-5 py-4.5">
                <h2 className="text-[15px] font-extrabold text-foreground">Result by topic</h2>
                {detail.byTopic.map((t) => (
                  <div key={t.topic} className="flex flex-col gap-1.5">
                    <p className="flex justify-between text-[13px] font-bold text-foreground">
                      {t.topic}
                      <span className="text-xs font-semibold text-muted-foreground">
                        {t.correctCount} of {t.totalCount}
                      </span>
                    </p>
                    <div className="h-2 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${t.correctCount} of ${t.totalCount} correct`}>
                      <div className="h-full rounded-full bg-primary" style={{ width: `${(t.correctCount / Math.max(t.totalCount, 1)) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </section>
            )}
            {detail.toReview.length > 0 && (
              <section id="quiz-review" className="flex scroll-mt-4 flex-col gap-2.5 rounded-[14px] border border-border bg-card px-5 py-4.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] font-extrabold text-foreground">To review</h2>
                  <Badge className="h-6 bg-warning px-3 text-xs font-semibold text-white">
                    {detail.toReview.length} {detail.toReview.length === 1 ? "question" : "questions"}
                  </Badge>
                </div>
                {detail.toReview.map((item) => {
                  const n = questions.findIndex((q) => q.id === item.questionId) + 1;
                  return (
                    <div key={item.questionId} className="flex flex-col gap-2.5 border-t border-border pt-2.5 first:border-0 first:pt-0">
                      {n > 0 && <p className="text-xs font-bold text-muted-foreground">Question {n}</p>}
                      <p className="text-sm leading-snug font-bold text-foreground">{item.prompt}</p>
                      <p className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
                        <span className="size-2 shrink-0 rounded-full bg-destructive" aria-hidden />
                        Your answer: {item.yourAnswerText.join(", ")}
                      </p>
                      <p className="flex items-center gap-2 text-[13px] font-bold text-foreground">
                        <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden />
                        Correct: {item.correctAnswerText.join(", ")}
                      </p>
                      {item.explanation && <p className="text-xs leading-snug text-muted-foreground">{item.explanation}</p>}
                    </div>
                  );
                })}
              </section>
            )}
          </div>
        )}
        {actions(null, passed ? <Button onClick={onNext}>{nextLabel} ›</Button> : null)}
      </div>
    );
  }

  // ── answering ──
  const question = questions[step];
  const multiple = question.type === "multiple";
  const selected = asList(answers[question.id]);
  const fb = feedback[question.id];
  const checked = question.id in feedback;
  const last = step === questions.length - 1;
  const typed = question.type === "text" || question.type === "numeric";
  const typedAnswer = typeof answers[question.id] === "string" ? (answers[question.id] as string) : "";
  const listed = isListQuestion(question);
  const ungraded = isUngraded(question);
  const essay = question.type === "essay";
  const hotspot = question.type === "hotspot";
  const answered = listed ? isListAnswered(question, answers[question.id]) : typed || essay || hotspot ? typedAnswer.trim() !== "" : selected.length > 0;

  function toggle(optionId: string) {
    if (checked) return;
    setAnswers((prev) => ({
      ...prev,
      [question.id]: multiple ? (selected.includes(optionId) ? selected.filter((id) => id !== optionId) : [...selected, optionId]) : optionId,
    }));
  }

  async function primary() {
    // Questions without a right answer have nothing to check, so they go straight on.
    if (ungraded) {
      if (last) await submit(answers);
      else setStep(step + 1);
      return;
    }
    if (!checked) {
      setBusy(true);
      let given: QuizAnswerFeedback | null = null;
      try {
        const answer = listed ? listOf(question, answers[question.id]) : answers[question.id];
        given = await authFetch<QuizAnswerFeedback>(`${base}/quiz-answer`, { method: "POST", body: { questionId: question.id, answer } });
      } catch {
        // No per-question feedback available: carry on to the next question.
      }
      setBusy(false);
      setFeedback((prev) => ({ ...prev, [question.id]: given }));
      if (given) return;
    }
    if (last) await submit(answers);
    else setStep(step + 1);
  }

  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <LessonHeader crumbs={crumbs} title={lesson.title} chips={chips} />
      {step === 0 && introBlocks}
      <div className="flex items-center gap-1.5" aria-label={`Question ${step + 1} of ${questions.length}`}>
        <p className="mr-0.5 text-[13px] font-extrabold text-foreground">
          Question {step + 1} of {questions.length}
        </p>
        {questions.map((q, i) => {
          const f = feedback[q.id];
          return <span key={q.id} className={cn("h-1.5 w-12 rounded-sm", f ? (f.correct ? "bg-success" : "bg-destructive") : i === step ? "bg-primary" : q.id in feedback || answers[q.id] ? "bg-primary/40" : "bg-muted")} />;
        })}
      </div>
      <section className="flex flex-col gap-3.5 rounded-[14px] border border-border bg-card px-5 py-5 sm:px-6">
        <h2 className="text-xl leading-snug font-extrabold text-foreground">{question.prompt}</h2>
        <p className="text-xs font-medium text-muted-foreground">
          {essay ? "Write your answer. It is saved for your manager and not scored." : ungraded ? "There is no right or wrong answer." : hotspot ? "Click the picture where the answer is." : listed ? listHint(question) : question.type === "text" ? "Type your answer." : question.type === "numeric" ? "Type a number." : multiple ? "Select all that apply." : "Select one answer."}
        </p>
        {listed && (
          <ListQuestionInput
            question={question}
            value={listOf(question, answers[question.id])}
            onChange={(next) => !checked && setAnswers((prev) => ({ ...prev, [question.id]: next }))}
            locked={checked}
            correct={fb ? fb.correct : null}
          />
        )}
        {essay && <EssayInput value={typedAnswer} onChange={(v) => setAnswers((prev) => ({ ...prev, [question.id]: v }))} />}
        {hotspot && question.imageBlockId && (
          <HotspotInput
            src={`/enrollments/${enrollmentId}/lessons/${lesson.id}/blocks/${question.imageBlockId}/content`}
            value={typedAnswer}
            locked={checked}
            regions={fb?.regions}
            onChange={(v) => setAnswers((prev) => ({ ...prev, [question.id]: v }))}
          />
        )}
        {typed && (
          <Input
            aria-label="Your answer"
            inputMode={question.type === "numeric" ? "decimal" : "text"}
            autoComplete="off"
            maxLength={200}
            value={typedAnswer}
            disabled={checked}
            onChange={(e) => setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
            onKeyDown={(e) => e.key === "Enter" && answered && !busy && void primary()}
            className={cn(fb && (fb.correct ? "border-success" : "border-destructive"))}
          />
        )}
        {!typed && !listed && !essay && !hotspot && question.options.map((option) => {
          const isSel = selected.includes(option.id);
          const isCorrect = !!fb && fb.correctOptionIds.includes(option.id);
          return (
            <OptionRow
              key={option.id}
              option={option}
              multiple={multiple}
              selected={isSel}
              locked={checked}
              correct={isCorrect}
              wrong={!!fb && isSel && !isCorrect}
              onToggle={() => toggle(option.id)}
            />
          );
        })}
      </section>
      {fb && (
        <div role="status" className={cn("flex flex-col gap-1 rounded-xl px-4.5 py-3.5", fb.correct ? "bg-success-tint text-success" : "bg-destructive-tint text-destructive")}>
          <p className="text-sm font-extrabold">{fb.correct ? "Correct." : "Not quite."}</p>
          {!fb.correct && !hotspot && (typed || listed) && fb.correctAnswerText && fb.correctAnswerText.length > 0 && <p className="text-[13px] font-medium">Correct answer: {fb.correctAnswerText.join(listed ? "; " : ", ")}</p>}
          {fb.explanation && <p className="text-[13px] leading-normal font-medium">{fb.explanation}</p>}
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {actions(
        <Button variant="outline" className="h-10" disabled={step === 0 || busy} onClick={() => setStep(step - 1)}>
          ‹ Previous question
        </Button>,
        <Button className="h-10" disabled={!answered || busy} onClick={primary}>
          {!checked && !ungraded ? "Check answer" : last ? "Submit answers" : "Next question ›"}
        </Button>,
      )}
    </div>
  );
}
