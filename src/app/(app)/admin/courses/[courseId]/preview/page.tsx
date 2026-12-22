"use client";

import { ReadingLesson } from "@/components/learner/player/reading";
import { PracticeCheckProvider } from "@/components/practice-block";
import type { QuizAnswerFeedback } from "@/types/proposed";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Eye } from "lucide-react";
import type { Course, CourseModule, LessonBlock, QuizAnswer, QuizQuestion } from "@/types/shared";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { RequireAuth } from "@/components/require-auth";
import { BuilderHeaderBar } from "@/components/builder-header-bar";
import { BuilderBreadcrumb } from "@/components/builder-breadcrumb";
import { LessonBlocksBody } from "@/components/lesson-content-body";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CourseWithModules = Course & { modules: CourseModule[] };

// "See what a learner would see" without needing a real enrollment — the
// gap flagged this session: the builder had no way to check a course
// actually works before assigning it to anyone. Fetches the same
// admin-scoped GET /courses/:id the builder itself uses (so it includes
// quiz answer keys — this is never reachable by a learner), and never
// writes anything back: "mark complete"/quiz submission are local state
// only, no PATCH/POST to the real enrollment/progress endpoints.
function quizContent(block: LessonBlock): { questions: QuizQuestion[]; passingScorePct: number } {
  const json = block.contentJson;
  const questions =
    json && typeof json === "object" && "questions" in json && Array.isArray(json.questions)
      ? (json.questions as QuizQuestion[])
      : [];
  const passingScorePct =
    json && typeof json === "object" && "passingScorePct" in json && typeof json.passingScorePct === "number"
      ? json.passingScorePct
      : 0;
  return { questions, passingScorePct };
}

function isQuestionCorrect(question: QuizQuestion, answer: QuizAnswer | undefined): boolean {
  if (question.type === "multiple") {
    const correct = new Set(question.correctOptionIds ?? []);
    const given = new Set(Array.isArray(answer) ? answer : answer ? [answer] : []);
    return given.size === correct.size && [...given].every((id) => correct.has(id));
  }
  return answer === question.correctOptionId;
}

function PreviewQuiz({ block, onDone }: { block: LessonBlock; onDone: (passed: boolean) => void }) {
  const { questions, passingScorePct } = quizContent(block);
  const [answers, setAnswers] = useState<Record<string, QuizAnswer>>({});
  const [result, setResult] = useState<{ scorePct: number; passed: boolean } | null>(null);

  if (questions.length === 0) {
    return <p className="text-sm text-muted-foreground">This quiz has no questions yet.</p>;
  }

  if (result) {
    return (
      <div className={cn("rounded-lg border p-4", result.passed ? "border-success/30 bg-success/10" : "border-destructive/30 bg-destructive/10")}>
        <p className="text-sm font-medium text-foreground">
          Score: {result.scorePct}% — {result.passed ? "Passed" : "Not passed"}
        </p>
      </div>
    );
  }

  const allAnswered = questions.every((q) => {
    const a = answers[q.id];
    return q.type === "multiple" ? Array.isArray(a) && a.length > 0 : typeof a === "string";
  });

  return (
    <div className="flex flex-col gap-5">
      {passingScorePct > 0 && <p className="text-xs text-muted-foreground">Passing score: {passingScorePct}%</p>}
      {questions.map((question, index) => {
        const isMultiple = question.type === "multiple";
        const selected = answers[question.id];
        const selectedIds = Array.isArray(selected) ? selected : selected ? [selected] : [];
        return (
          <div key={question.id} className="flex flex-col gap-2">
            <p className="text-sm font-medium text-foreground">
              {index + 1}. {question.prompt}
            </p>
            <div className="flex flex-col gap-1.5">
              {question.options.map((option) => (
                <label
                  key={option.id}
                  className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-foreground/80 has-checked:border-primary has-checked:bg-primary/5"
                >
                  <input
                    type={isMultiple ? "checkbox" : "radio"}
                    name={`preview-quiz-${question.id}`}
                    checked={selectedIds.includes(option.id)}
                    onChange={() => {
                      const next = isMultiple
                        ? selectedIds.includes(option.id)
                          ? selectedIds.filter((id) => id !== option.id)
                          : [...selectedIds, option.id]
                        : option.id;
                      setAnswers((prev) => ({ ...prev, [question.id]: next }));
                    }}
                    className="accent-primary"
                  />
                  {option.text}
                </label>
              ))}
            </div>
          </div>
        );
      })}
      <div>
        <Button
          disabled={!allAnswered}
          onClick={() => {
            const correctCount = questions.filter((q) => isQuestionCorrect(q, answers[q.id])).length;
            const scorePct = Math.round((correctCount / questions.length) * 100);
            const passed = scorePct >= passingScorePct;
            setResult({ scorePct, passed });
            onDone(passed);
          }}
        >
          Submit answers
        </Button>
      </div>
    </div>
  );
}

function PreviewContent({ courseId }: { courseId: string }) {
  const { authFetch } = useAuth();
  const [course, setCourse] = useState<CourseWithModules | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  // Which quiz blocks have a result in this session — keyed by block id
  // since a lesson can now hold more than one quiz block.
  const [answeredBlockIds, setAnsweredBlockIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    authFetch<CourseWithModules>(`/courses/${courseId}`)
      .then((data) => !cancelled && setCourse(data))
      .catch(() => !cancelled && setError("Couldn't load this course."));
    return () => {
      cancelled = true;
    };
  }, [authFetch, courseId]);

  const modules = useMemo(() => (course ? [...course.modules].sort((a, b) => a.sortOrder - b.sortOrder) : []), [course]);
  const lessons = useMemo(
    () => modules.flatMap((m) => [...m.lessons].sort((a, b) => a.sortOrder - b.sortOrder)),
    [modules],
  );
  const activeLesson = lessons.find((l) => l.id === activeLessonId) ?? lessons[0] ?? null;
  const quizBlocks = useMemo(
    () => (activeLesson ? activeLesson.blocks.filter((b) => b.type === "quiz") : []),
    [activeLesson],
  );
  const allQuizzesAnswered = quizBlocks.every((b) => answeredBlockIds.has(b.id));

  if (error) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm text-destructive">{error}</p>
        <Link href={`/admin/courses/${courseId}`} className="text-sm text-primary hover:underline">
          Back to builder
        </Link>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-336 flex-1 gap-6 p-4 sm:p-8">
          <div className="w-64 shrink-0 space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-8 skeleton rounded-md" />
            ))}
          </div>
          <div className="h-64 flex-1 skeleton rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <BuilderHeaderBar className="justify-between">
        <BuilderBreadcrumb trail={[{ label: course.title, href: `/admin/courses/${courseId}` }, { label: "Preview" }]} />
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Eye className="size-3.5" />
          Preview — progress isn&rsquo;t saved
        </span>
      </BuilderHeaderBar>

      <main className="mx-auto flex w-full max-w-336 flex-1 gap-6 p-4 sm:p-8">
        <nav className="w-64 shrink-0">
          {modules.map((module) => (
            <div key={module.id} className="mb-4">
              <p className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {module.title}
              </p>
              <ul className="flex flex-col gap-0.5">
                {[...module.lessons]
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((lesson) => {
                    const isActive = activeLesson?.id === lesson.id;
                    const isDone = completedIds.has(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <button
                          onClick={() => setActiveLessonId(lesson.id)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                            isActive ? "bg-primary/10 text-primary" : "text-foreground/80 hover:bg-muted",
                          )}
                        >
                          <span>{lesson.title}</span>
                          {isDone && (
                            <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
                              <Check className="size-3" strokeWidth={2.5} />
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </nav>

        <Card className="flex-1 p-8">
          {activeLesson ? (
            <div className="flex flex-col gap-4">
              <h2 className="font-display text-lg font-semibold text-foreground">{activeLesson.title}</h2>
              <PracticeCheckProvider
                value={(block, questionId, answer) =>
                  authFetch<QuizAnswerFeedback>(`/modules/${activeLesson.moduleId}/lessons/${activeLesson.id}/blocks/${block.id}/practice-answer`, { method: "POST", body: { questionId, answer } })
                }
              >
              {/* A lesson without a quiz is shown in the same paged reader the learner gets. */}
              {!activeLesson.blocks.some((b) => b.type === "quiz") ? (
                <ReadingLesson
                  className="h-[68dvh] min-h-96 flex-none"
                  key={activeLesson.id}
                  lesson={activeLesson}
                  mediaSrc={(block) => (block.contentKey ? `/modules/${activeLesson.moduleId}/lessons/${activeLesson.id}/blocks/${block.id}/content` : null)}
                />
              ) : (
              <LessonBlocksBody
                lesson={activeLesson}
                mediaSrc={(block) =>
                  block.contentKey ? `/modules/${activeLesson.moduleId}/lessons/${activeLesson.id}/blocks/${block.id}/content` : null
                }
                renderQuizBlock={(block) => (
                  <PreviewQuiz block={block} onDone={() => setAnsweredBlockIds((prev) => new Set(prev).add(block.id))} />
                )}
              />
              )}
              </PracticeCheckProvider>

              <div>
                <Button
                  variant={completedIds.has(activeLesson.id) ? "secondary" : "default"}
                  disabled={completedIds.has(activeLesson.id) || !allQuizzesAnswered}
                  onClick={() => setCompletedIds((prev) => new Set(prev).add(activeLesson.id))}
                >
                  {completedIds.has(activeLesson.id) ? "Completed" : "Mark complete"}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">This course has no lessons yet.</p>
          )}
        </Card>
      </main>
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

export default function CoursePreviewPage() {
  const { courseId } = useParams<{ courseId: string }>();
  return (
    <RequireAuth>
      <RoleGate courseId={courseId} />
    </RequireAuth>
  );
}

function RoleGate({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  if (!isManagerOrAdmin(user)) return <NoAccess />;
  return (
      <PreviewContent courseId={courseId} />
  );
}
