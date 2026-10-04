"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2, Mail, X } from "lucide-react";
import type { AiJobProgress, AiLessonState, AiStageKey } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { StudioHeader, outlineBtn } from "./studio-parts";

// Figma "Studio · 2 AI is drafting" (62:2230). The page asks GET /ai/jobs/:id every 1.5 s; each answer holds the
// whole picture (stages and outline), so a reload or a second tab loses nothing. When the job completes the page
// moves on to the review screen by itself.

const STAGES: Record<AiStageKey, { title: string; done: string; waiting: string }> = {
  reading_brief: { title: "Reading your brief", done: "Topic, audience and tone understood", waiting: "Topic, audience and tone" },
  outlining: { title: "Outlining modules", done: "Modules and lessons planned", waiting: "Planning the structure" },
  writing_lessons: { title: "Writing lessons", done: "All lessons written", waiting: "Starts after the outline" },
  creating_quiz: { title: "Creating quiz questions", done: "Questions added", waiting: "Starts after the lessons" },
  checking: { title: "Checking tone and sources", done: "Checks finished", waiting: "Last step" },
};
const MODULE_CHIP: Record<AiLessonState, { label: string; cls: string }> = {
  ready: { label: "Ready", cls: "bg-success-tint text-success" },
  writing: { label: "Writing…", cls: "bg-primary-tint text-primary" },
  queued: { label: "Queued", cls: "bg-secondary text-muted-foreground" },
  failed: { label: "Needs attention", cls: "bg-destructive-tint text-destructive" },
};

const eta = (s: number | null) => (s == null ? "" : s < 10 ? "A few seconds left" : s < 90 ? "About a minute left" : `About ${Math.ceil(s / 60)} minutes left`);

function Dot({ state }: { state: "done" | "active" | "waiting" | "failed"; small?: boolean }) {
  return state === "done" ? (
    <span className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-success text-white" aria-label="Done"><Check className="size-3.25" strokeWidth={2.5} aria-hidden /></span>
  ) : state === "active" ? (
    <span className="flex size-5.5 shrink-0 items-center justify-center rounded-full border border-primary bg-primary-tint text-primary" aria-label="In progress"><Loader2 className="size-3.25 animate-spin motion-reduce:animate-none" aria-hidden /></span>
  ) : state === "failed" ? (
    <span className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-destructive text-white" aria-label="Failed"><X className="size-3.25" strokeWidth={2.5} aria-hidden /></span>
  ) : (
    <span className="size-5.5 shrink-0 rounded-full border border-border" aria-label="Waiting" />
  );
}

export function StudioDraftScreen({ courseId, jobId, title }: { courseId: string; jobId: string; title?: string }) {
  const { authFetch } = useAuth();
  const router = useRouter();
  const [job, setJob] = useState<AiJobProgress | null>(null);
  const [lost, setLost] = useState(false);
  const done = useRef(false);

  useEffect(() => {
    let stale = false;
    async function poll() {
      try {
        const j = await authFetch<AiJobProgress>(`/ai/jobs/${jobId}`);
        if (stale) return;
        setJob(j);
        setLost(false);
        if (j.status === "failed") done.current = true;
        if (j.status === "completed" && !done.current) {
          done.current = true;
          setTimeout(() => router.replace(`/admin/studio/${courseId}`), 900);
        }
      } catch {
        if (!stale) setLost(true);
      }
    }
    void poll();
    const t = setInterval(() => {
      if (!done.current) void poll();
    }, 1500);
    return () => {
      stale = true;
      clearInterval(t);
    };
  }, [authFetch, jobId, courseId, router]);

  async function cancel() {
    await authFetch(`/ai/jobs/${jobId}/cancel`, { method: "POST" }).catch(() => {});
    router.push("/admin/studio");
  }

  const failed = job?.status === "failed";
  const lessons = job?.outline.reduce((n, m) => n + m.lessons.length, 0) ?? 0;

  return (
    <div className="flex flex-1 flex-col">
      <StudioHeader
        title="AI Course Studio"
        trail={[{ label: title ?? "New course" }, { label: "AI Course Studio" }]}
        chip="Beta"
        right={
          <button type="button" onClick={cancel} className={outlineBtn}>
            <X className="size-4" aria-hidden /> Cancel
          </button>
        }
      />
      <div className="mx-auto flex w-full max-w-336 flex-col gap-6 p-4 sm:p-8">
      {lost && !job && (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <AlertCircle className="size-6 text-destructive" aria-hidden />
          <p className="text-sm text-foreground">We lost track of the draft. It may still be running.</p>
          <Link href="/admin/studio" className={outlineBtn}>
            Back to Studio
          </Link>
        </div>
      )}
      {!job && !lost && <div className="h-96 skeleton rounded-2xl" aria-busy aria-label="Loading progress" />}
      {job && (
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <section className="flex w-full flex-col gap-4.5 rounded-2xl border border-border bg-card p-6 lg:w-100 lg:shrink-0" aria-label="Progress">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-lg font-semibold tracking-tight text-foreground">{failed ? "The draft stopped" : job.status === "completed" ? "Draft ready" : "Drafting your course"}</h2>
              <p className="text-[13px] text-muted-foreground" aria-live="polite">{failed ? "Nothing was published." : job.status === "completed" ? "Opening the review…" : eta(job.etaSeconds)}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={job.progressPct} aria-valuemin={0} aria-valuemax={100} aria-label="Draft progress">
                <div className={cn("h-full rounded-full transition-[width]", failed ? "bg-destructive" : "bg-primary")} style={{ width: `${job.progressPct}%` }} />
              </div>
              <span className="text-sm font-semibold text-foreground">{job.progressPct}%</span>
            </div>
            {job.stages.map((s) => {
              const text = STAGES[s.key];
              const active = s.state === "active";
              return (
                <div key={s.key} className={cn("flex items-center gap-3", active && "rounded-xl bg-primary-tint p-3")}>
                  <Dot state={s.state} />
                  <div className={cn("flex flex-col gap-px", s.state === "waiting" && "text-muted-foreground")}>
                    <p className={cn("text-sm text-foreground", s.state === "waiting" ? "font-medium text-muted-foreground" : "font-semibold")}>{text.title}</p>
                    <p className="text-xs text-muted-foreground">{s.detail ?? (s.state === "done" ? text.done : text.waiting)}</p>
                  </div>
                </div>
              );
            })}
            {failed ? (
              <div role="alert" className="flex flex-col gap-3 rounded-xl bg-destructive-tint p-3.5 text-xs text-destructive">
                <p>{job.error ?? "The AI service did not answer."} Your brief is saved.</p>
                <Link href="/admin/studio" className="w-fit rounded-lg bg-card px-3 py-1.5 text-[13px] font-medium text-foreground">Try again</Link>
              </div>
            ) : (
              <p className="flex items-start gap-2.5 rounded-xl bg-secondary p-3.5 text-xs leading-4.5 text-muted-foreground">
                <Mail className="mt-0.5 size-4 shrink-0" aria-hidden /> You can leave this page. We will notify you when the draft is ready to review.
              </p>
            )}
          </section>

          <section className="flex min-w-0 flex-1 flex-col gap-4 rounded-2xl border border-border bg-card p-6" aria-label="Live outline">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">Live outline</h2>
                <p className="text-[13px] text-muted-foreground">Modules appear as soon as they are written</p>
              </div>
              <span className="flex-1" />
              {job.outline.length > 0 && <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">{job.outline.length} modules · {lessons} lessons</span>}
            </div>
            {job.outline.length === 0 && <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">The outline shows up here as soon as it is planned.</p>}
            {job.outline.map((m, mi) => {
              const chip = MODULE_CHIP[m.state];
              return (
                <div key={m.moduleId ?? `m${mi}`} className="flex flex-col gap-2.5 rounded-xl border border-border p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-tint text-xs font-semibold text-primary">{mi + 1}</span>
                    {m.title ? <p className="text-[15px] font-semibold text-foreground">{m.title}</p> : <span className="h-3.5 w-60 rounded-md bg-border" />}
                    <span className="flex-1" />
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", chip.cls)}>{chip.label}</span>
                  </div>
                  {m.lessons.map((l, li) => (
                    <div key={l.lessonId ?? `l${li}`} className={cn("flex items-center gap-3 rounded-[10px] px-3 py-2.5", l.state === "writing" ? "bg-primary-tint" : "bg-secondary")}>
                      <span className="flex size-4.5 shrink-0 items-center justify-center">
                        {l.state === "ready" ? <Check className="size-4.5 rounded-full bg-success p-0.5 text-white" strokeWidth={3} aria-label="Ready" /> : l.state === "writing" ? <Loader2 className="size-4.5 animate-spin text-primary motion-reduce:animate-none" aria-label="Writing" /> : l.state === "failed" ? <AlertCircle className="size-4.5 text-destructive" aria-label="Failed" /> : <span className="size-4.5 rounded-full border border-border" aria-label="Queued" />}
                      </span>
                      {l.title ? <p className="text-sm font-medium text-foreground">{l.title}</p> : <span className="h-2.5 w-44 rounded-md bg-border" />}
                      {l.state === "failed" && (
                        <Link href={`/admin/courses/${courseId}`} className="ml-auto text-xs font-medium text-primary hover:underline">Write manually</Link>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </section>
        </div>
      )}
      </div>
    </div>
  );
}
