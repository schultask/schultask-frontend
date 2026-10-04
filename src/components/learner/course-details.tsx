"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Award, Calendar, Check, ChevronDown, ChevronRight, ChevronUp, Clock, FileText, Lock, Play } from "lucide-react";
import type { CourseModule, Lesson } from "@/types/shared";
import type { LearnerCourseView, LessonMeta } from "@/types/proposed";
import { useLearnerCourse } from "@/lib/use-learner-course";
import { daysLeftLabel, formatDay } from "@/lib/learner-data";
import { ProgressRing } from "@/components/ui/progress-ring";
import { initials } from "@/components/app-shell";
import { cn } from "@/lib/utils";

// Figma "Learner · Course details" (51:1470): hero with progress ring, the module accordion (modules
// unlock in order), and a right rail with what is next, progress, deadline, certificate and outcomes.

const KIND_LABEL = { video: "Video", reading: "Reading", quiz: "Quiz" } as const;
const lessonMetaText = (m: LessonMeta) => `${KIND_LABEL[m.kind]}${m.durationMinutes > 0 ? ` · ${m.durationMinutes} min` : ""}`;

type ModuleState = "done" | "running" | "not_started" | "locked";
function moduleState(module: CourseModule, meta: Record<string, LessonMeta>): ModuleState {
  const statuses = module.lessons.map((l) => meta[l.id]?.status ?? "not_started");
  if (statuses.length > 0 && statuses.every((s) => s === "completed")) return "done";
  if (statuses.length > 0 && statuses.every((s) => s === "locked")) return "locked";
  return statuses.some((s) => s === "completed" || s === "in_progress") ? "running" : "not_started";
}

function LessonStatusDot({ status }: { status: LessonMeta["status"] }) {
  if (status === "completed")
    return (
      <span className="flex size-6 items-center justify-center rounded-full bg-success text-primary-foreground">
        <Check className="size-3.5" strokeWidth={2.5} aria-label="Completed" />
      </span>
    );
  if (status === "in_progress")
    return (
      <span className="flex size-6 items-center justify-center rounded-full border-2 border-primary bg-primary-tint text-primary">
        <Play className="size-2.5 fill-current" aria-label="In progress" />
      </span>
    );
  if (status === "locked")
    return (
      <span className="flex size-6 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        <Lock className="size-3" aria-label="Locked" />
      </span>
    );
  return <span className="size-6 rounded-full border-2 border-input bg-card" aria-label="Not started" />;
}

function ModuleCard({
  module,
  index,
  open,
  onToggle,
  view,
}: {
  module: CourseModule;
  index: number;
  open: boolean;
  onToggle: () => void;
  view: LearnerCourseView;
}) {
  const state = moduleState(module, view.lessonMeta);
  const total = module.lessons.length;
  const done = module.lessons.filter((l) => view.lessonMeta[l.id]?.status === "completed").length;
  const locked = state === "locked";
  const chip = {
    done: { text: `Completed · ${done}/${total}`, cls: "bg-success-tint text-success" },
    running: { text: `In progress · ${done}/${total}`, cls: "bg-primary-tint text-primary" },
    not_started: { text: "Not started", cls: "bg-secondary text-muted-foreground" },
    locked: { text: `Unlocks after Module ${index}`, cls: "bg-secondary text-muted-foreground" },
  }[state];
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <div className={cn("overflow-hidden rounded-[14px] bg-card", state === "running" ? "border-[1.5px] border-primary" : "border border-border")}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3.5 px-5 py-4 text-left outline-none focus-visible:bg-accent">
        {state === "done" ? (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success text-primary-foreground">
            <Check className="size-5" strokeWidth={2.5} aria-hidden />
          </span>
        ) : state === "locked" ? (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
            <Lock className="size-4.5" aria-hidden />
          </span>
        ) : (
          <ProgressRing value={state === "running" ? Math.max((done / Math.max(total, 1)) * 100, 25) : 0} size={40} strokeWidth={4} trackClassName="stroke-primary-tint" >
            <span className="text-sm font-semibold text-primary">{index + 1}</span>
          </ProgressRing>
        )}
        <span className={cn("flex min-w-0 flex-col", locked && "text-muted-foreground")}>
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Module {index + 1}</span>
          <span className={cn("text-[17px] font-semibold", !locked && "text-foreground")}>{module.title}</span>
        </span>
        <span className="flex-1" />
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap", chip.cls)}>{chip.text}</span>
        <Chevron className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />
      </button>
      {open && !locked && (
        <>
          <div className="h-px bg-border" />
          <ul className="flex flex-col px-5 pt-2 pb-3">
            {module.lessons.map((lesson: Lesson, i) => {
              const meta = view.lessonMeta[lesson.id];
              const status = meta?.status ?? "not_started";
              const current = lesson.id === view.currentLessonId && status !== "completed";
              const href = `/courses/${view.id}/learn?lesson=${lesson.id}`;
              return (
                <li key={lesson.id} className="flex">
                  <span className="flex w-10 shrink-0 flex-col items-center">
                    <span className={cn("h-5 w-px", i > 0 && "bg-border")} aria-hidden />
                    <LessonStatusDot status={status} />
                    <span className={cn("w-px flex-1", i < module.lessons.length - 1 && "bg-border")} aria-hidden />
                  </span>
                  <Link
                    href={href}
                    className={cn(
                      "my-0 flex h-16 min-w-0 flex-1 items-center gap-3 rounded-[10px] pr-4 pl-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      current ? "bg-primary-tint" : "hover:bg-accent",
                    )}
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-medium text-foreground">{lesson.title}</span>
                      {meta && (
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <FileText className="size-3" strokeWidth={1.75} aria-hidden />
                          {lessonMetaText(meta)}
                        </span>
                      )}
                    </span>
                    {current ? (
                      <span className="flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-1.5 text-[13px] font-medium text-primary-foreground">
                        <Play className="size-3 fill-current" aria-hidden />
                        Resume
                      </span>
                    ) : (
                      <ChevronRight className="size-4 text-muted-foreground" strokeWidth={1.75} aria-hidden />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function RailCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-5", className)}>{children}</div>;
}

export function CourseDetails() {
  const { enrollmentId: param } = useParams<{ enrollmentId: string }>();
  const { view, error } = useLearnerCourse(param);
  const [openIds, setOpenIds] = useState<Set<string> | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

  const modules = useMemo(() => view?.course.modules ?? [], [view]);
  const lessons = useMemo(() => modules.flatMap((m) => m.lessons), [modules]);

  if (error) {
    return (
      <div className="mx-auto flex w-full max-w-296 flex-col items-center gap-3 p-16 text-center">
        <p className="text-sm text-destructive">{error}</p>
        <Link href="/courses" className="text-sm font-medium text-primary hover:underline">
          Back to my courses
        </Link>
      </div>
    );
  }
  if (!view) {
    return (
      <div className="mx-auto flex w-full max-w-296 flex-col gap-6 p-8">
        <div className="h-9 w-72 skeleton rounded-full" />
        <div className="h-68 skeleton rounded-[20px]" />
        <div className="grid gap-8 lg:grid-cols-[1fr_312px]">
          <div className="h-96 skeleton rounded-2xl" />
          <div className="h-96 skeleton rounded-2xl" />
        </div>
      </div>
    );
  }

  const { course } = view;
  const doneCount = lessons.filter((l) => view.lessonMeta[l.id]?.status === "completed").length;
  const minutes = lessons.reduce((n, l) => n + (view.lessonMeta[l.id]?.durationMinutes ?? 0), 0);
  const minutesLeft = lessons
    .filter((l) => view.lessonMeta[l.id]?.status !== "completed")
    .reduce((n, l) => n + (view.lessonMeta[l.id]?.durationMinutes ?? 0), 0);
  const currentLesson = lessons.find((l) => l.id === view.currentLessonId) ?? null;
  const currentMeta = currentLesson ? view.lessonMeta[currentLesson.id] : null;
  const defaultOpen = modules.find((m) => moduleState(m, view.lessonMeta) === "running") ?? modules.find((m) => moduleState(m, view.lessonMeta) === "not_started");
  const isOpen = (id: string) => (openIds ? openIds.has(id) : id === defaultOpen?.id);
  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev ?? (defaultOpen ? [defaultOpen.id] : []));
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allOpen = modules.every((m) => isOpen(m.id));
  const tags = [
    ...view.topicTags,
    view.difficulty.charAt(0).toUpperCase() + view.difficulty.slice(1),
    `${lessons.length} lessons`,
    ...(minutes > 0 ? [`${minutes} min`] : []),
  ];
  const resumeHref = `/courses/${view.id}/learn${currentLesson ? `?lesson=${currentLesson.id}` : ""}`;

  return (
    <div className="mx-auto flex w-full max-w-296 flex-col gap-6 p-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
        <Link href="/courses" aria-label="Back to my courses" className="flex size-8.5 items-center justify-center rounded-full border border-border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />
        </Link>
        <Link href="/courses" className="text-muted-foreground hover:underline">
          My courses
        </Link>
        <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
        <span className="font-medium text-foreground">{course.title}</span>
      </nav>

      <section className="relative flex items-center gap-8 overflow-hidden rounded-[20px] bg-[linear-gradient(164.5deg,var(--brand-from)_0%,var(--brand-to)_70.922%)] px-6 py-8 text-white sm:px-10 sm:py-9">
        <div className="absolute -top-47.5 right-0 size-110 rounded-full bg-white/7" aria-hidden />
        <div className="absolute top-37.5 right-90 size-60 rounded-full bg-white/7" aria-hidden />
        <div className="relative flex min-w-0 flex-1 flex-col items-start gap-3.5 lg:max-w-160">
          <ul className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <li key={t} className="rounded-full bg-white/16 px-3 py-1.25 text-xs font-medium">
                {t}
              </li>
            ))}
          </ul>
          <h1 className="text-[38px] leading-tight font-semibold tracking-tight">{course.title}</h1>
          {course.description && <p className="text-[15px]">{course.description}</p>}
          {view.author.name && (
            <p className="flex items-center gap-2.5 text-[13px]">
              <span className="flex size-7 items-center justify-center rounded-full bg-white text-[10px] font-semibold text-primary">{initials(view.author.name)}</span>
              Created by {view.author.name} · updated {formatDay(course.updatedAt.slice(0, 10), true)}
            </p>
          )}
        </div>
        <div className="relative hidden shrink-0 md:block">
          <ProgressRing value={view.progressPct} size={150} strokeWidth={12} trackClassName="stroke-white/25" arcClassName="stroke-white">
            <span className="text-[32px] leading-none font-semibold tracking-tight">{view.progressPct}%</span>
            <span className="mt-1 text-xs">complete</span>
          </ProgressRing>
        </div>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_312px]">
        <section className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[22px] font-semibold tracking-tight text-foreground">Course content</h2>
              <p className="text-[13px] text-muted-foreground">
                {modules.length} modules · {lessons.length} lessons{minutes > 0 && ` · ${minutes} min`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpenIds(allOpen ? new Set() : new Set(modules.map((m) => m.id)))}
              className="text-sm font-medium text-primary hover:underline"
            >
              {allOpen ? "Collapse all" : "Expand all"}
            </button>
          </div>
          <ul className="flex flex-wrap gap-5 text-[13px] text-muted-foreground" aria-label="Legend">
            <li className="flex items-center gap-2"><span className="flex size-4.5 items-center justify-center rounded-full bg-success text-primary-foreground"><Check className="size-2.5" strokeWidth={3} /></span>Completed</li>
            <li className="flex items-center gap-2"><span className="flex size-4.5 items-center justify-center rounded-full bg-primary text-primary-foreground"><Play className="size-2 fill-current" /></span>In progress</li>
            <li className="flex items-center gap-2"><span className="size-4.5 rounded-full border-2 border-input bg-card" />Not started</li>
            <li className="flex items-center gap-2"><span className="flex size-4.5 items-center justify-center rounded-full bg-secondary"><Lock className="size-2.5" /></span>Locked</li>
          </ul>
          <div className="flex flex-col gap-4">
            {modules.map((m, i) => (
              <ModuleCard key={m.id} module={m} index={i} view={view} open={isOpen(m.id)} onToggle={() => toggle(m.id)} />
            ))}
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          {currentLesson && (
            <RailCard>
              <p className="text-[11px] font-medium tracking-[0.1em] text-muted-foreground">UP NEXT</p>
              <p className="text-[17px] font-semibold tracking-tight text-foreground">{currentLesson.title}</p>
              {currentMeta && (
                <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                  <Clock className="size-3.5" strokeWidth={1.75} aria-hidden />
                  {lessonMetaText(currentMeta)}
                </p>
              )}
              <Link href={resumeHref} className="flex items-center justify-center gap-2 rounded-[10px] bg-primary py-3 text-[15px] font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50">
                <Play className="size-3.5 fill-current" aria-hidden />
                {view.status === "not_started" ? "Start lesson" : "Resume lesson"}
              </Link>
            </RailCard>
          )}
          <RailCard>
            <p className="text-[15px] font-semibold text-foreground">Your progress</p>
            <div className="flex gap-1.5">
              {lessons.map((l) => {
                const s = view.lessonMeta[l.id]?.status;
                return <span key={l.id} className={cn("h-2 flex-1 rounded", s === "completed" ? "bg-primary" : l.id === view.currentLessonId ? "bg-primary-tint" : "bg-secondary")} />;
              })}
            </div>
            <p className="flex justify-between text-[13px]"><span className="text-muted-foreground">Lessons</span><span className="font-medium text-foreground">{doneCount} of {lessons.length}</span></p>
            {minutesLeft > 0 && (
              <p className="flex justify-between text-[13px]"><span className="text-muted-foreground">Time left</span><span className="font-medium text-foreground">about {minutesLeft} min</span></p>
            )}
          </RailCard>
          {view.dueDate && now && (
            <RailCard>
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-[10px] bg-warning-tint text-warning"><Calendar className="size-5" strokeWidth={1.75} aria-hidden /></span>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">Due {formatDay(view.dueDate, true)}</span>
                  <span className="text-xs text-muted-foreground">{daysLeftLabel(view.dueDate, now)}</span>
                </span>
              </div>
            </RailCard>
          )}
          <RailCard>
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-secondary text-muted-foreground"><Award className="size-5" strokeWidth={1.75} aria-hidden /></span>
              <span className="flex flex-col">
                <span className="text-sm font-semibold text-foreground">Certificate</span>
                {view.certificate.available ? (
                  <Link href={`/courses/${view.id}/complete`} className="text-xs font-medium text-primary hover:underline">View your certificate</Link>
                ) : (
                  <span className="text-xs text-muted-foreground">Finish all {view.certificate.requiredLessonCount || lessons.length} lessons to unlock it.</span>
                )}
              </span>
            </div>
          </RailCard>
          {view.learningOutcomes.length > 0 && (
            <RailCard>
              <p className="text-[15px] font-semibold text-foreground">What you will learn</p>
              <ul className="flex flex-col gap-3.5">
                {view.learningOutcomes.map((o) => (
                  <li key={o} className="flex items-start gap-2.5 text-[13px] text-foreground">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary"><Check className="size-3" strokeWidth={2.5} aria-hidden /></span>
                    {o}
                  </li>
                ))}
              </ul>
            </RailCard>
          )}
        </aside>
      </div>
    </div>
  );
}
