"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, EyeOff, MessageSquareText } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { PageFrame } from "@/components/page-frame";
import { Card } from "./parts";

type Response = {
  questionId: string;
  prompt: string;
  type: "survey" | "essay";
  lessonId: string;
  lessonTitle: string;
  answeredCount: number;
  shown: boolean;
  options: { id: string; text: string; count: number; pct: number }[];
  answers: { text: string; at: string; name: string | null }[];
};

// What learners chose in survey questions and wrote in essay questions. Nothing here is graded.
// Without named results the server holds a question back until enough people answered, so one person cannot be picked out.
export function CourseResponses({ courseId }: { courseId: string }) {
  const { authFetch } = useAuth();
  const [data, setData] = useState<{ questions: Response[] } | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    authFetch<{ questions: Response[] }>(`/analytics/course/${courseId}/responses`).then(setData).catch(() => setFailed(true));
    authFetch<{ title: string }>(`/courses/${courseId}`).then((c) => setTitle(c.title)).catch(() => {});
  }, [authFetch, courseId]);

  return (
    <PageFrame>
      <div className="flex flex-col gap-1">
        <Link href="/analytics" className="flex w-fit items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
          <ArrowLeft className="size-3.5" aria-hidden /> Analytics
        </Link>
        <h1 className="text-[28px] font-bold tracking-tight text-foreground">Survey and essay answers</h1>
        <p className="text-[15px] text-muted-foreground">{title ?? "This course"}. These questions have no right answer, so they are not scored.</p>
      </div>

      {failed && <p role="alert" className="text-sm text-destructive">Could not load the answers. Try again.</p>}
      {!data && !failed && <div className="h-64 skeleton rounded-2xl" aria-busy aria-label="Loading answers" />}
      {data?.questions.length === 0 && (
        <Card className="flex flex-col items-center gap-2 py-12 text-center">
          <MessageSquareText className="size-8 text-muted-foreground" aria-hidden />
          <h2 className="text-lg font-semibold text-foreground">No survey or essay questions</h2>
          <p className="max-w-md text-sm text-muted-foreground">Add a survey or essay question to a quiz in this course. What learners answer shows up here.</p>
        </Card>
      )}

      {data?.questions.map((q) => (
        <Card key={q.questionId} className="flex flex-col gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              {q.type === "survey" ? "Survey" : "Essay"} · {q.lessonTitle}
            </p>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">{q.prompt}</h2>
            <p className="text-[13px] text-muted-foreground">
              {q.answeredCount} {q.answeredCount === 1 ? "learner" : "learners"} answered
            </p>
          </div>

          {!q.shown && (
            <p className="flex items-start gap-2 rounded-lg bg-secondary p-3 text-[13px] text-muted-foreground">
              <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
              Answers stay hidden until 5 learners have answered, so no one can be picked out. Named results are off for managers in Settings.
            </p>
          )}
          {q.shown && q.answeredCount === 0 && <p className="text-sm text-muted-foreground">No answers yet.</p>}

          {q.shown && q.type === "survey" && q.answeredCount > 0 && (
            <ul className="flex flex-col gap-3">
              {q.options.map((o) => (
                <li key={o.id} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-foreground">{o.text}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {o.count} · {o.pct}%
                    </span>
                  </div>
                  <span className="h-2 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${o.pct}%`}>
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${o.pct}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          )}

          {q.shown && q.type === "essay" && q.answers.length > 0 && (
            <ul className="flex flex-col gap-3">
              {q.answers.map((a, i) => (
                <li key={i} className="rounded-lg border border-border p-3">
                  <p className="text-sm whitespace-pre-wrap text-foreground">{a.text}</p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {a.name ?? "Anonymous"} · {new Date(a.at).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ))}
    </PageFrame>
  );
}
