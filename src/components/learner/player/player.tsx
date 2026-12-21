"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Loader2, Lock, Maximize2, Minimize2, TriangleAlert } from "lucide-react";
import type { Enrollment, LessonBlock, QuizAnswer } from "@/types/shared";
import { PracticeCheckProvider } from "@/components/practice-block";
import type { QuizAnswerFeedback } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api";
import { AcknowledgementContext } from "@/components/lesson-content-body";
import { coursesLabel } from "@/lib/roles";
import { formatDay } from "@/lib/learner-data";
import { useLearnerCourse } from "@/lib/use-learner-course";
import { firstOpenLessonId, flattenLessons, lessonStatuses, sortedBlocks, type FlatLesson } from "@/lib/player-model";
import { LessonBlockBody } from "@/components/lesson-content-body";
import { Button } from "@/components/ui/button";
import { LessonHeader, lessonChips, useLessonNote } from "./parts";
import { ReadingLesson } from "./reading";
import { cn } from "@/lib/utils";
import { VideoLesson } from "./video";
import { QuizLesson } from "./quiz";

// Figma "Course player, one shell" (102:635 to 102:1562): one shell for every lesson type. A top bar (back link,
// course and lesson, progress, due date, full screen), the lesson in a stage card, and one bottom bar (Previous,
// status, Next). There is no course outline, since lessons open one after the other. Lessons unlock in order. The shell hosts the native reading, video and quiz lessons; the SCORM / H5P runtime in the spec has no
// backend yet and is not built.

const AUTOPLAY_KEY = "schultask:autoplay-next";

function BackLink() {
  const { user } = useAuth();
  return (
    <Link href="/courses" className="flex shrink-0 items-center gap-1 text-[13px] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:underline">
      <ChevronLeft className="size-4" aria-hidden />
      <span className="hidden sm:inline">{coursesLabel(user)}</span>
      <span className="sr-only sm:hidden">{coursesLabel(user)}</span>
    </Link>
  );
}

// The loading state (Figma 102:1269): the shell is already there, the lesson area says it is loading. Also the
// route's loading.tsx, so cold and warm opens look the same.
export function PlayerLoading() {
  return (
    <div className="flex h-dvh flex-col bg-background" aria-busy="true">
      <header className="flex h-15 shrink-0 items-center gap-4 border-b border-border bg-card px-4 sm:px-6">
        <BackLink />
        <span className="hidden h-6 w-px bg-border md:block" />
        <div className="flex flex-col gap-1.5">
          <div className="skeleton h-3.5 w-44 rounded" />
          <div className="skeleton h-2.5 w-60 max-w-full rounded" />
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-80 shrink-0 flex-col gap-4 border-r border-border bg-card p-5 lg:flex">
          <div className="skeleton h-4 w-36 rounded" />
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="skeleton size-5 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-1.5">
                <div className="skeleton h-3 w-4/5 rounded" />
                <div className="skeleton h-2.5 w-1/3 rounded" />
              </div>
            </div>
          ))}
        </aside>
        <div className="flex min-w-0 flex-1 flex-col gap-4 bg-muted lg:p-6">
          <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-card text-center lg:rounded-2xl lg:border lg:border-border">
            <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
            <p className="text-sm font-semibold text-foreground">Loading lesson…</p>
            <p className="text-xs text-muted-foreground">Opening your saved place. This takes a few seconds.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PlayerContent() {
  const { enrollmentId: param } = useParams<{ enrollmentId: string }>();
  const wanted = useSearchParams().get("lesson");
  const router = useRouter();
  const { user, authFetch } = useAuth();
  const { view, setView, error, retry } = useLearnerCourse(param);
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set());
  const [confirmedHere, setConfirmedHere] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [autoplay, setAutoplay] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [focus, setFocus] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  const label = coursesLabel(user);

  const flat = useMemo(() => (view ? flattenLessons(view.course.modules) : []), [view]);
  const statuses = useMemo(() => (view ? lessonStatuses(view, doneIds) : {}), [view, doneIds]);

  const active: FlatLesson | undefined =
    flat.find((f) => f.lesson.id === wanted && statuses[f.lesson.id] !== "locked") ??
    flat.find((f) => f.lesson.id === firstOpenLessonId(flat, statuses)) ??
    flat[flat.length - 1];
  const activeId = active?.lesson.id ?? "";
  const note = useLessonNote(view?.id ?? "", activeId);

  useEffect(() => {
    setNow(new Date());
    try {
      setAutoplay(localStorage.getItem(AUTOPLAY_KEY) === "1");
    } catch {}
  }, []);

  // The first open counts as the start of the course (it flips status off "not_started", so it fires once).
  useEffect(() => {
    if (!view || startedRef.current || view.status !== "not_started") return;
    startedRef.current = true;
    void authFetch("/events", { method: "POST", body: { verb: "course_started", objectId: view.course.id } }).catch(() => {});
  }, [authFetch, view]);

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [activeId]);

  // Tell the server when a lesson is opened. Its minimum time counts from the first open.
  const viewId = view?.id;
  useEffect(() => {
    if (!viewId || !activeId) return;
    void authFetch(`/enrollments/${viewId}/lessons/${activeId}/open`, { method: "POST" }).catch(() => {});
  }, [authFetch, viewId, activeId]);

  // Page full screen: the browser's own full screen when it allows it, with the shell hiding its lists either
  // way. Escape (or the browser leaving full screen) turns it off again.
  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFocus(false);
    const onFs = () => !document.fullscreenElement && setFocus(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [focus]);

  function toggleFocus() {
    const next = !focus;
    setFocus(next);
    try {
      if (next) void document.documentElement.requestFullscreen?.().catch(() => {});
      else if (document.fullscreenElement) void document.exitFullscreen();
    } catch {}
  }

  if (error || (view && flat.length === 0)) {
    // Figma 102:1367: the shell stays, the stage says what happened. Progress already saved is kept.
    return (
      <div className="flex h-dvh flex-col bg-background">
        <header className="flex h-15 shrink-0 items-center gap-4 border-b border-border bg-card px-4 sm:px-6">
          <BackLink />
        </header>
        <div className="flex flex-1 flex-col bg-muted lg:p-6">
          <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 bg-card px-6 text-center lg:rounded-2xl lg:border lg:border-border">
            <span className="flex size-12 items-center justify-center rounded-xl bg-warning-tint text-warning">
              <TriangleAlert className="size-6" aria-hidden />
            </span>
            <p className="text-lg font-bold text-foreground">{error ? "This lesson could not be loaded" : "This course has no lessons yet"}</p>
            <p className="max-w-md text-[13px] text-muted-foreground">{error ?? "Your admin has not added any lessons. Check back later."}</p>
            <div className="flex gap-2">
              {error && <Button onClick={retry}>Try again</Button>}
              <Button variant="secondary" onClick={() => router.push("/courses")}>
                Back to {label}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (!view || !active) return <PlayerLoading />;

  const go = (id: string) => router.push(`/courses/${view.id}/learn?lesson=${id}`);
  const meta = view.lessonMeta[activeId];
  const kind = meta?.kind ?? (active.lesson.blocks.some((b) => b.type === "quiz") ? "quiz" : active.lesson.blocks.some((b) => b.type === "video") ? "video" : "reading");
  const prev = flat[active.index - 1];
  const next = flat[active.index + 1];
  const doneCount = flat.filter((f) => statuses[f.lesson.id] === "completed").length;
  const pct = Math.round((doneCount / flat.length) * 100);
  const isDone = statuses[activeId] === "completed";
  const crumbs = `${view.course.title}  ›  Module ${active.moduleIndex + 1} · ${active.module.title}  ›  Lesson ${active.index + 1}`;
  const nextLabel = next ? `Next: ${next.lesson.title}` : "Finish course";
  const completeHref = `/courses/${view.id}/complete`;

  async function complete(): Promise<boolean> {
    if (!view || statuses[activeId] === "completed") return true;
    setSaving(true);
    setSaveError(null);
    try {
      // The server checks the rules, records the completion and works out the progress.
      const updated = await authFetch<Enrollment>(`/enrollments/${view.id}/lessons/${activeId}/complete`, { method: "POST" });
      setDoneIds((prev) => new Set(prev).add(activeId));
      setView({ ...view, progressPct: updated.progressPct, status: updated.status });
      return true;
    } catch (err) {
      // A lesson with a minimum time says how long is left (the server counts from when it was opened).
      const left = err instanceof ApiError && err.details?.code === "minimum_time" ? err.details.retryAfterSeconds : undefined;
      const unconfirmed = err instanceof ApiError && err.details?.code === "blocks_incomplete";
      setSaveError(
        left
          ? `Take a little more time with this lesson. You can continue in ${left} seconds.`
          : unconfirmed
            ? "Confirm the statement in this lesson first."
            : "Couldn't save your progress. Try again.",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function goNext(completeFirst: boolean) {
    if (completeFirst && !(await complete())) return;
    if (next) go(next.lesson.id);
    else router.push(completeHref);
  }

  const toggleAutoplay = () => {
    setAutoplay((v) => {
      try {
        localStorage.setItem(AUTOPLAY_KEY, v ? "0" : "1");
      } catch {}
      return !v;
    });
  };

  const acknowledgement = {
    acknowledged: new Set([...(view.acknowledgedBlockIds ?? []), ...confirmedHere]),
    confirm: async (blockId: string) => {
      await authFetch(`/enrollments/${view.id}/lessons/${activeId}/blocks/${blockId}/acknowledge`, { method: "POST" });
      setConfirmedHere((prev) => new Set(prev).add(blockId));
      setSaveError(null);
    },
  };

  const mediaSrc = (blockId: string, hasKey: boolean) => (hasKey ? `/enrollments/${view.id}/lessons/${activeId}/blocks/${blockId}/content` : null);
  const quizBlock = active.lesson.blocks.find((b) => b.type === "quiz");
  const captions = kind === "video" && sortedBlocks(active.lesson).some((b) => b.type === "video" && (b.contentJson as { hasCaptions?: boolean } | null)?.hasCaptions);
  const header = <LessonHeader crumbs={crumbs} title={active.lesson.title} chips={lessonChips(meta, captions ? ["Captions on"] : [])} compact={kind !== "quiz" && kind !== "video"} />;
  const nextLessonText = next ? "Next lesson" : "Finish course";
  // Next is open once the lesson is done; a quiz must be passed first. Reading and video complete on Next.
  const nextBlocked = kind === "quiz" && !isDone;
  const statusText = saveError ?? (saving ? "Saving…" : isDone ? "Completed and saved" : kind === "quiz" ? "Pass the quiz to continue" : "Not completed yet");

  const paged = kind !== "quiz" && kind !== "video";
  const stage = (
    <div className={cn("mx-auto flex w-full max-w-276 flex-1 flex-col px-4 py-6 sm:px-8", paged && "min-h-0")}>
      {kind === "quiz" && quizBlock ? (
        <QuizLesson
          key={activeId}
          enrollmentId={view.id}
          lesson={active.lesson}
          block={quizBlock}
          meta={meta}
          crumbs={crumbs}
          alreadyPassed={isDone}
          nextLabel={nextLabel}
          introBlocks={
            sortedBlocks(active.lesson).some((b) => b.type !== "quiz") ? (
              <div className="flex flex-col gap-3 rounded-[14px] border border-border bg-card p-5">
                {sortedBlocks(active.lesson)
                  .filter((b) => b.type !== "quiz")
                  .map((b) => (
                    <LessonBlockBody key={b.id} block={b} title={active.lesson.title} mediaSrc={mediaSrc(b.id, !!b.contentKey)} />
                  ))}
              </div>
            ) : null
          }
          onPassed={async () => {
            await complete();
          }}
          onNext={() => goNext(false)}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3.5">
          {kind === "video" ? (
            <VideoLesson
              key={activeId}
              enrollmentId={view.id}
              lesson={active.lesson}
              kicker={`Module ${active.moduleIndex + 1} · Lesson ${active.index + 1}`}
              note={note}
              header={header}
              onEnded={() => void (autoplay ? goNext(true) : complete())}
            />
          ) : (
            <>
              {header}
              <ReadingLesson key={activeId} lesson={active.lesson} note={note} resumeKey={`schultask:step:${activeId}`} mediaSrc={(b) => mediaSrc(b.id, !!b.contentKey)} />
            </>
          )}
        </div>
      )}
    </div>
  );

  const practiceCheck = (block: LessonBlock, questionId: string, answer: QuizAnswer) =>
    authFetch<QuizAnswerFeedback>(`/enrollments/${view.id}/lessons/${block.lessonId}/blocks/${block.id}/practice-answer`, { method: "POST", body: { questionId, answer } });

  return (
    <PracticeCheckProvider value={practiceCheck}>
    <AcknowledgementContext.Provider value={acknowledgement}>
    <div className="flex h-dvh flex-col bg-background">
      <header className="flex h-15 shrink-0 items-center gap-3 border-b border-border bg-card px-4 sm:gap-4 sm:px-6">
        <BackLink />
        <span className="hidden h-6 w-px bg-border md:block" />
        <div className="flex min-w-0 flex-1 flex-col md:flex-none">
          <Link href={`/courses/${view.id}`} className="truncate text-sm font-semibold text-foreground outline-none hover:underline focus-visible:underline">
            {view.course.title}
          </Link>
          <span className="truncate text-[11px] text-muted-foreground">
            Lesson {active.index + 1} of {flat.length}
            <span className="hidden md:inline"> · {active.lesson.title}</span>
          </span>
        </div>
        <span className="hidden flex-1 md:block" />
        <div className="hidden min-w-0 flex-col gap-1 md:flex">
          <span className="text-[11px] whitespace-nowrap text-muted-foreground">{pct}% complete</span>
          <div className="h-1.5 w-40 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
          </div>
        </div>
        {view.dueDate && now && <span className="hidden rounded-full bg-warning-tint px-3 py-1 text-[11px] font-medium whitespace-nowrap text-warning lg:inline-flex">Due {formatDay(view.dueDate)}</span>}
        <Button variant="outline" size="icon-sm" className="hidden lg:inline-flex" aria-label={focus ? "Leave full screen" : "Full screen"} aria-pressed={focus} onClick={toggleFocus}>
          {focus ? <Minimize2 /> : <Maximize2 />}
        </Button>
      </header>
      <div className="h-1 shrink-0 bg-secondary md:hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
        <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="relative flex min-w-0 flex-1 flex-col bg-muted lg:gap-4 lg:p-6">
          <main className={cn("flex min-h-0 flex-1 flex-col", !paged && "overflow-hidden bg-card lg:rounded-2xl lg:border lg:border-foreground/15 lg:shadow-sm")}>
            {paged ? (
              stage
            ) : (
              <ScrollArea viewportRef={mainRef} className="flex-1">
                {stage}
              </ScrollArea>
            )}
          </main>

          {focus && (
            <div className="absolute right-10 bottom-10 max-lg:hidden">
              {isDone ? (
                <Button className="h-10 shadow-lg" disabled={saving} onClick={() => void goNext(false)}>
                  {nextLessonText} <ChevronRight aria-hidden />
                </Button>
              ) : (
                kind !== "quiz" && (
                  <Button className="h-10 shadow-lg" disabled={saving} onClick={() => void complete()}>
                    Mark complete
                  </Button>
                )
              )}
            </div>
          )}

          {!focus && (
            <>
              <div className="hidden shrink-0 items-center gap-3 lg:flex">
                <Button variant="outline" className="h-10" disabled={!prev || statuses[prev.lesson.id] === "locked"} onClick={() => prev && go(prev.lesson.id)}>
                  <ChevronLeft aria-hidden /> Previous
                </Button>
                <p className="flex flex-1 items-center justify-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
                  {nextBlocked && <Lock className="size-3.5" aria-hidden />}
                  <span className={saveError ? "text-destructive" : undefined}>{statusText}</span>
                </p>
                {kind === "video" && (
                  <button type="button" role="switch" aria-checked={autoplay} onClick={toggleAutoplay} className="text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:underline">
                    Auto-play next: {autoplay ? "On" : "Off"}
                  </button>
                )}
                {!isDone && kind !== "quiz" && (
                  <Button variant="secondary" className="h-10" disabled={saving} onClick={() => void complete()}>
                    Mark complete
                  </Button>
                )}
                <Button className="h-10" disabled={saving || nextBlocked} onClick={() => void goNext(!isDone && kind !== "quiz")}>
                  {nextLessonText} <ChevronRight aria-hidden />
                </Button>
              </div>
              <div className="flex shrink-0 items-center gap-2.5 border-t border-border bg-card px-4 py-3 lg:hidden">
                <Button variant="outline" size="icon" aria-label="Previous lesson" disabled={!prev || statuses[prev.lesson.id] === "locked"} onClick={() => prev && go(prev.lesson.id)}>
                  <ChevronLeft />
                </Button>
                {isDone || kind === "quiz" ? (
                  <p className="flex-1 text-center text-xs text-muted-foreground" aria-live="polite">
                    {statusText}
                  </p>
                ) : (
                  <Button variant="secondary" className="h-10 flex-1" disabled={saving} onClick={() => void complete()}>
                    Mark complete
                  </Button>
                )}
                <Button size="icon" aria-label={nextLessonText} disabled={saving || nextBlocked} onClick={() => void goNext(!isDone && kind !== "quiz")}>
                  <ChevronRight />
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
    </AcknowledgementContext.Provider>
    </PracticeCheckProvider>
  );
}

export function LessonPlayer() {
  return (
    <Suspense fallback={<PlayerLoading />}>
      <PlayerContent />
    </Suspense>
  );
}
