"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { LessonBlock, QuizAnswer, QuizQuestion } from "@/types/shared";
import type { QuizAnswerFeedback } from "@/types/proposed";
import { Button } from "@/components/ui/button";
import { QuestionCard } from "@/components/learner/player/question-card";
import { isListAnswered, isListQuestion, isUngraded, listOf } from "@/components/learner/player/question-inputs";

// Practice questions answer at once and keep nothing. Where the answer is checked depends on who looks:
// a learner asks the enrollment route and an author's preview asks the editor route, so the page that
// shows the lesson provides the check and this block stays the same in both.
export type PracticeCheck = (block: LessonBlock, questionId: string, answer: QuizAnswer) => Promise<QuizAnswerFeedback>;
const PracticeCheckContext = createContext<PracticeCheck | null>(null);
export const PracticeCheckProvider = PracticeCheckContext.Provider;

export const practiceQuestions = (block: LessonBlock): QuizQuestion[] => {
  const json = block.contentJson as { questions?: unknown } | null;
  const all = Array.isArray(json?.questions) ? (json.questions as QuizQuestion[]) : [];
  // A picture question needs the lesson's image route, and a question without a right answer has nothing to check.
  return all.filter((q) => !isUngraded(q) && q.type !== "hotspot");
};

export function PracticeBlock({ block }: { block: LessonBlock }) {
  const check = useContext(PracticeCheckContext);
  const questions = useMemo(() => practiceQuestions(block), [block]);
  const [answers, setAnswers] = useState<Record<string, QuizAnswer>>({});
  const [feedback, setFeedback] = useState<Record<string, QuizAnswerFeedback | null>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (questions.length === 0) return <p className="text-sm text-muted-foreground">This practice block has no questions yet.</p>;

  const given = (q: QuizQuestion) => (isListQuestion(q) ? listOf(q, answers[q.id]) : answers[q.id]);
  const answered = (q: QuizQuestion) => {
    const a = answers[q.id];
    return isListQuestion(q) ? isListAnswered(q, a) : Array.isArray(a) ? a.length > 0 : typeof a === "string" && a.trim() !== "";
  };

  async function submit(q: QuizQuestion) {
    if (!check) return;
    setBusy(q.id);
    setError(null);
    try {
      const fb = await check(block, q.id, given(q) as QuizAnswer);
      setFeedback((prev) => ({ ...prev, [q.id]: fb }));
    } catch {
      setError("Couldn't check your answer. Try again.");
    }
    setBusy(null);
  }

  function retry(q: QuizQuestion) {
    setFeedback((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[q.id];
      return next;
    });
  }

  const story = (block.contentJson as { scenario?: unknown } | null)?.scenario;

  return (
    <div className="flex flex-col gap-6">
      {typeof story === "string" && story.trim() && (
        <div className="flex flex-col gap-1 rounded-xl border-l-4 border-primary bg-primary/5 px-5 py-4">
          <p className="text-xs font-bold tracking-wide text-primary uppercase">Scenario</p>
          <p className="text-base leading-relaxed text-foreground">{story}</p>
        </div>
      )}
      {questions.map((q, i) => {
        const fb = feedback[q.id];
        const checked = q.id in feedback;
        return (
          <div key={q.id} className="flex flex-col gap-3.5">
            <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              Practice {questions.length > 1 ? `${i + 1} of ${questions.length}` : ""}
            </p>
            <QuestionCard question={q} value={answers[q.id]} onChange={(next) => setAnswers((prev) => ({ ...prev, [q.id]: next }))} feedback={fb} checked={checked} hotspotSrc="" onEnter={() => answered(q) && !checked && void submit(q)} />
            <div>
              {checked ? (
                <Button variant="outline" onClick={() => retry(q)}>
                  Try again
                </Button>
              ) : (
                <Button disabled={!answered(q) || busy === q.id || !check} onClick={() => void submit(q)}>
                  Check answer
                </Button>
              )}
            </div>
          </div>
        );
      })}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
