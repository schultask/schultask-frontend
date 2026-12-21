"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { closestCenter, DndContext, type DragEndEvent, PointerSensor, KeyboardSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AlertCircle, AlertTriangle, Check, ChevronDown, ChevronRight, Eye, FileText, GripVertical, Loader2, Plus, Sparkles } from "lucide-react";
import type { CourseModule, Lesson, LessonBlock, QuizQuestion } from "@/types/shared";
import type { AiDraftStart, LessonProposalAction, LessonSuggestion, LessonSuggestionAction, QualityCheck, StudioReview } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { RichTextEditor } from "@/components/rich-text-editor";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PublishDialog } from "./studio-publish";
import { StudioHeader, outlineBtn } from "./studio-parts";
import { COURSE_CHANGES, RegenerateButton } from "./regenerate-button";
import { CourseHistory } from "./course-history";
import { CourseSources } from "./course-sources";
import { PicturesToAdd, pendingPictures } from "./pictures-to-add";

// Figma "Studio · 3 Review and edit" (63:1600): outline on the left, the selected lesson in the middle, the
// assistant and quality checks on the right. Text edits and renames use the builder's existing routes, and so do
// reordering and adding modules or lessons. Quiz questions and other blocks open in the builder lesson page.

type Status = "saved" | "saving" | "error";
const ACTIONS: { id: LessonSuggestionAction; label: string }[] = [
  { id: "shorten", label: "Make it shorter" },
  { id: "add_example", label: "Add an example" },
  { id: "simplify", label: "Simplify language" },
  { id: "translate_de", label: "Translate to German" },
];
const textBlock = (l: Lesson | undefined) => l?.blocks.find((b) => b.type === "text");
const bodyOf = (b: LessonBlock) => ((b.contentJson as { body?: string } | null)?.body ?? "");
const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

function Sortable({ id, children }: { id: string; children: (h: React.HTMLAttributes<HTMLButtonElement>, drag: boolean) => React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn(isDragging && "relative z-10 opacity-80")}>
      {children({ ...attributes, ...listeners } as React.HTMLAttributes<HTMLButtonElement>, isDragging)}
    </div>
  );
}
const Grip = ({ handle, label }: { handle: React.HTMLAttributes<HTMLButtonElement>; label: string }) => (
  <button type="button" aria-label={label} {...handle} className="cursor-grab rounded text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <GripVertical className="size-3.5" aria-hidden />
  </button>
);

function Outline({ courseId, modules, selected, onSelect, onChanged, onReorderModules, onReorderLessons }: { courseId: string; modules: CourseModule[]; selected: string | null; onSelect: (id: string) => void; onChanged: () => void; onReorderModules: (ids: string[]) => void; onReorderLessons: (moduleId: string, ids: string[]) => void }) {
  const { authFetch } = useAuth();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const lessonCount = modules.reduce((n, m) => n + m.lessons.length, 0);
  const owner = modules.find((m) => m.lessons.some((l) => l.id === selected))?.id;
  const isOpen = (id: string) => open[id] ?? id === owner;

  const dragModules = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = modules.map((m) => m.id);
    onReorderModules(arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id))));
  };
  const dragLessons = (m: CourseModule) => (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = m.lessons.map((l) => l.id);
    onReorderLessons(m.id, arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id))));
  };

  async function addModule() {
    await authFetch(`/courses/${courseId}/modules`, { method: "POST", body: { title: "New module" } });
    onChanged();
  }
  async function addLesson(m: CourseModule) {
    const l = await authFetch<Lesson>(`/modules/${m.id}/lessons`, { method: "POST", body: { title: "New lesson" } });
    setOpen((o) => ({ ...o, [m.id]: true }));
    onChanged();
    onSelect(l.id);
  }

  return (
    <section className="flex w-full flex-col gap-3 rounded-2xl border border-border bg-card p-4.5 lg:w-75 lg:shrink-0" aria-label="Outline">
      <div className="flex items-center gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">Outline</h2>
          <p className="text-xs text-muted-foreground">
            {modules.length} modules · {lessonCount} lessons
          </p>
        </div>
        <span className="flex-1" />
        <button type="button" onClick={() => void addModule()} className="flex items-center gap-1 rounded text-xs font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          <Plus className="size-3.5" aria-hidden /> Module
        </button>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragModules}>
        <SortableContext items={modules.map((m) => m.id)} strategy={verticalListSortingStrategy}>
          {modules.map((m, mi) => (
            <Sortable key={m.id} id={m.id}>
              {(handle) => (
                <div className="flex flex-col gap-1 rounded-xl border border-border p-1.5">
                  <div className="flex items-center gap-2 p-1.5">
                    <Grip handle={handle} label={`Reorder module ${m.title}`} />
                    <span className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-primary-tint text-[11px] font-semibold text-primary">{mi + 1}</span>
                    <button type="button" aria-expanded={isOpen(m.id)} onClick={() => setOpen((o) => ({ ...o, [m.id]: !isOpen(m.id) }))} className="flex min-w-0 flex-1 items-center gap-2 rounded text-left text-[13px] font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span className="min-w-0 flex-1 truncate">{m.title}</span>
                      {isOpen(m.id) ? <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden /> : <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />}
                    </button>
                  </div>
                  {isOpen(m.id) && (
                    <>
                      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragLessons(m)}>
                        <SortableContext items={m.lessons.map((l) => l.id)} strategy={verticalListSortingStrategy}>
                          {m.lessons.map((l) => (
                            <Sortable key={l.id} id={l.id}>
                              {(h) => (
                                <div className={cn("flex items-center gap-2 rounded-lg px-2.5 py-2", l.id === selected ? "bg-primary-tint" : "hover:bg-accent")}>
                                  <Grip handle={h} label={`Reorder lesson ${l.title}`} />
                                  <button type="button" aria-current={l.id === selected ? "true" : undefined} onClick={() => onSelect(l.id)} className={cn("flex min-w-0 flex-1 items-center gap-2 rounded text-left text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring", l.id === selected ? "font-semibold text-primary" : "text-foreground")}>
                                    <FileText className="size-3.75 shrink-0" aria-hidden />
                                    <span className="truncate">{l.title}</span>
                                  </button>
                                </div>
                              )}
                            </Sortable>
                          ))}
                        </SortableContext>
                      </DndContext>
                      <button type="button" onClick={() => void addLesson(m)} className="flex w-fit items-center gap-1.5 rounded px-2.5 py-1.75 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                        <Plus className="size-3.25" aria-hidden /> Add lesson
                      </button>
                    </>
                  )}
                </div>
              )}
            </Sortable>
          ))}
        </SortableContext>
      </DndContext>
      <p className="flex items-center gap-2 rounded-[10px] bg-secondary p-3 text-xs text-muted-foreground">
        <GripVertical className="size-3.5 shrink-0" aria-hidden /> Drag modules and lessons to reorder
      </p>
    </section>
  );
}

function QuizCard({ block, builderHref }: { block: LessonBlock; builderHref: string }) {
  const questions = ((block.contentJson as { questions?: QuizQuestion[] } | null)?.questions ?? []) as (QuizQuestion & { explanation?: string })[];
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-4.5">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-success-tint px-2.5 py-1 text-xs font-medium text-success">Knowledge check</span>
        <span className="flex-1" />
        <Link href={builderHref} className="text-xs font-medium text-primary hover:underline">
          Edit questions
        </Link>
      </div>
      {questions.map((q) => (
        <div key={q.id} className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-foreground">{q.prompt}</p>
          {q.options.map((o) => {
            const correct = q.correctOptionId === o.id || q.correctOptionIds?.includes(o.id);
            return (
              <div key={o.id} className={cn("flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px]", correct ? "border border-success bg-success-tint font-semibold text-foreground" : "border border-border text-foreground")}>
                <span className={cn("flex size-4 shrink-0 items-center justify-center rounded-full border", correct ? "border-success text-success" : "border-border")}>{correct && <Check className="size-2.5" strokeWidth={3} aria-hidden />}</span>
                <span className="flex-1">{o.text}</span>
                {correct && <span className="text-xs font-semibold text-success">Correct</span>}
              </div>
            );
          })}
          {!q.correctOptionId && !q.correctOptionIds?.length && <p className="text-xs font-medium text-destructive">No correct answer is marked.</p>}
          {!q.explanation && <p className="text-xs text-warning">No explanation yet.</p>}
        </div>
      ))}
    </div>
  );
}

export function StudioReviewScreen({ courseId }: { courseId: string }) {
  const { authFetch } = useAuth();
  const router = useRouter();
  const [review, setReview] = useState<StudioReview | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("saved");
  const [suggestion, setSuggestion] = useState<LessonSuggestion | null>(null);
  const [asking, setAsking] = useState<LessonProposalAction | null>(null);
  const [assistError, setAssistError] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [picturesOpen, setPicturesOpen] = useState(false);
  const [writing, setWriting] = useState(false);
  const [published, setPublished] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await authFetch<StudioReview>(`/courses/${courseId}/studio`);
      setReview(r);
      setFailed(false);
      setSelected((cur) => cur ?? r.modules[0]?.lessons[0]?.id ?? null);
    } catch {
      setFailed(true);
    }
  }, [authFetch, courseId]);
  useEffect(() => {
    void load();
  }, [load]);

  const lesson = useMemo(() => review?.modules.flatMap((m) => m.lessons.map((l) => ({ l, m }))).find((x) => x.l.id === selected), [review, selected]);
  const idx = lesson ? (review?.modules.findIndex((m) => m.id === lesson.m.id) ?? 0) : 0;
  const lessonNo = lesson ? lesson.m.lessons.findIndex((l) => l.id === lesson.l.id) + 1 : 0;

  async function save(fn: () => Promise<unknown>) {
    setStatus("saving");
    try {
      await fn();
      setStatus("saved");
      return true;
    } catch {
      setStatus("error");
      return false;
    }
  }

  async function saveBody(block: LessonBlock, html: string) {
    if (!lesson || html === bodyOf(block)) return;
    await save(() => authFetch(`/modules/${lesson.m.id}/lessons/${lesson.l.id}/blocks/${block.id}`, { method: "PATCH", body: { contentJson: { ...(block.contentJson as object | null), body: html } } }));
    void load();
  }
  async function saveTitle(title: string) {
    if (!lesson || !title.trim() || title === lesson.l.title) return;
    await save(() => authFetch(`/modules/${lesson.m.id}/lessons/${lesson.l.id}`, { method: "PATCH", body: { title: title.trim() } }));
    void load();
  }
  async function reorderModules(ids: string[]) {
    setReview((r) => r && { ...r, modules: ids.map((id) => r.modules.find((m) => m.id === id)!) });
    await save(() => authFetch(`/courses/${courseId}/modules/reorder`, { method: "PATCH", body: { order: ids } }));
  }
  async function reorderLessons(moduleId: string, ids: string[]) {
    setReview((r) => r && { ...r, modules: r.modules.map((m) => (m.id === moduleId ? { ...m, lessons: ids.map((id) => m.lessons.find((l) => l.id === id)!) } : m)) });
    await save(() => authFetch(`/modules/${moduleId}/lessons/reorder`, { method: "PATCH", body: { order: ids } }));
  }

  async function ask(action: LessonProposalAction) {
    if (!lesson) return;
    setAsking(action);
    setAssistError(null);
    setSuggestion(null);
    try {
      // "write" fills a lesson the draft could not write; the other actions edit text that is already there.
      setSuggestion(await authFetch<LessonSuggestion>(action === "write" ? `/ai/lessons/${lesson.l.id}/write` : `/ai/lessons/${lesson.l.id}/suggest`, action === "write" ? { method: "POST" } : { method: "POST", body: { action } }));
    } catch {
      setAssistError("The assistant could not answer. Try again.");
    }
    setAsking(null);
  }
  async function accept() {
    const block = textBlock(lesson?.l);
    if (!suggestion || !block || !lesson) return;
    if (await save(() => authFetch(`/modules/${lesson.m.id}/lessons/${lesson.l.id}/blocks/${block.id}`, { method: "PATCH", body: { contentJson: { ...(block.contentJson as object | null), body: suggestion.proposedBodyHtml } } }))) {
      setSuggestion(null);
      void load();
    }
  }

  if (failed && !review)
    return (
      <div className="flex flex-1 flex-col">
        <StudioHeader title="AI Course Studio" trail={[{ label: "AI Course Studio" }]} />
        <div className="mx-auto flex w-full max-w-336 flex-col gap-6 p-4 sm:p-8">
        <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <AlertCircle className="size-6 text-destructive" aria-hidden />
          <p className="text-sm text-foreground">This draft did not load.</p>
          <Button variant="outline" onClick={load}>
            Try again
          </Button>
        </div>
        </div>
      </div>
    );
  if (!review) return <div className="mx-auto w-full max-w-336 p-4 sm:p-8"><div className="h-[70vh] skeleton rounded-2xl" aria-busy aria-label="Loading the draft" /></div>;

  const block = textBlock(lesson?.l);
  const otherBlocks = lesson?.l.blocks.filter((b) => b !== block) ?? [];
  const builderHref = lesson ? `/admin/courses/${courseId}/lessons/${lesson.l.id}` : `/admin/courses/${courseId}`;
  const meta = lesson ? review.lessonMeta[lesson.l.id] : undefined;
  const pictures = pendingPictures(review.modules);
  const warnings = review.checks.filter((c) => c.severity === "warning").length;
  const blockers = review.checks.filter((c) => c.severity === "blocker").length;
  const chipTone = review.status === "draft" && review.aiGenerated;
  const checkIcon = (c: QualityCheck) => (c.severity === "ok" ? <Check className="size-4 text-success" aria-label="OK" /> : c.severity === "warning" ? <AlertTriangle className="size-4 text-warning" aria-label="Warning" /> : <AlertCircle className="size-4 text-destructive" aria-label="Blocker" />);

  return (
    <div className="flex flex-1 flex-col">
      <StudioHeader
        title={review.title}
        trail={[{ label: review.title, href: `/admin/courses/${courseId}` }, { label: "AI Course Studio" }]}
        chip={review.status === "published" ? "Published" : review.aiGenerated ? "AI draft · review needed" : "Draft"}
        chipTone={chipTone ? "warning" : "neutral"}
        right={
          <>
            <p role="status" className={cn("flex items-center gap-1.5 text-xs font-medium", status === "error" ? "text-destructive" : status === "saving" ? "text-muted-foreground" : "text-success")}>
              {status === "saving" ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : status === "saved" ? <Check className="size-3.5" aria-hidden /> : <AlertCircle className="size-3.5" aria-hidden />}
              {status === "saving" ? "Saving…" : status === "error" ? "Not saved. Try again." : "All changes saved"}
            </p>
            <CourseSources courseId={courseId} />
            {review.status === "draft" && <CourseHistory courseId={courseId} onRestored={() => { setSelected(null); void load(); }} />}
            {review.status === "draft" && (
              <RegenerateButton
                title="Write course again"
                changes={COURSE_CHANGES}
                warning="The AI writes all modules and lessons again from your brief. Your current modules and every edit you made are replaced. You can get the old outline back under Earlier outlines."
                onRegenerate={async (instruction) => {
                  const res = await authFetch<AiDraftStart>(`/ai/courses/${courseId}/regenerate`, { method: "POST", body: { instruction } });
                  router.push(`/admin/studio/${res.courseId}?job=${res.jobId}`);
                }}
              />
            )}
            <Link href={`/admin/courses/${courseId}/preview`} className={outlineBtn}>
              <Eye className="size-4" aria-hidden /> Preview
            </Link>
            <Button className="w-42" onClick={() => setPublishOpen(true)}>
              Publish
            </Button>
          </>
        }
      />
      <div className="mx-auto flex w-full max-w-336 flex-col gap-6 p-4 sm:p-8">
      {review.outlineApproval && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg bg-primary-tint px-4 py-3 text-[13px] text-foreground">
          <p className="min-w-0 flex-1">
            <span className="font-semibold">Check the outline first.</span> Change titles, move lessons, add or remove them. When it fits, the AI writes the lessons.
          </p>
          <Button
            disabled={writing}
            onClick={async () => {
              setWriting(true);
              try {
                const res = await authFetch<AiDraftStart>(`/courses/${courseId}/ai-draft/write`, { method: "POST" });
                router.push(`/admin/studio/${courseId}?job=${res.jobId}`);
              } catch {
                setWriting(false);
              }
            }}
          >
            {writing ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />} Write the lessons
          </Button>
        </div>
      )}
      {published && (
        <p role="status" className="rounded-lg bg-success-tint px-4 py-3 text-[13px] font-medium text-success">
          {published}{" "}
          <Link href="/admin/courses" className="underline">
            Back to the builder
          </Link>
        </p>
      )}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <Outline courseId={courseId} modules={review.modules} selected={selected} onSelect={(id) => (setSelected(id), setSuggestion(null))} onChanged={load} onReorderModules={reorderModules} onReorderLessons={reorderLessons} />

        <section className="flex min-w-0 flex-1 flex-col gap-4.5 rounded-2xl border border-border bg-card p-5 sm:p-7" aria-label="Lesson editor">
          {lesson ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Module {idx + 1} · Lesson {lessonNo}
                </span>
                {meta && <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">{meta.kind === "quiz" ? "Quiz" : meta.kind === "video" ? "Video" : "Reading"} · {meta.durationMinutes} min</span>}
                {meta?.aiWritten && <span className="rounded-full bg-primary-tint px-2.5 py-1 text-xs font-medium text-primary">AI written</span>}
              </div>
              <input key={lesson.l.id} aria-label="Lesson title" defaultValue={lesson.l.title} onBlur={(e) => void saveTitle(e.target.value)} className="w-full bg-transparent text-[28px] font-semibold tracking-tight text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" />
              {block ? <RichTextEditor key={`${lesson.l.id}-${bodyOf(block).length}`} value={bodyOf(block)} onBlurContent={(h) => void saveBody(block, h)} placeholder="Write the lesson…" /> : <p className="rounded-xl bg-secondary px-4 py-3 text-sm text-muted-foreground">This lesson has no text.</p>}
              {otherBlocks.map((b) =>
                b.type === "quiz" ? (
                  <QuizCard key={b.id} block={b} builderHref={builderHref} />
                ) : (
                  <div key={b.id} className="flex items-center gap-2 rounded-xl border border-border p-4 text-sm text-foreground">
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground">{b.type}</span>
                    <span className="flex-1" />
                    <Link href={builderHref} className="text-xs font-medium text-primary hover:underline">
                      Edit in builder
                    </Link>
                  </div>
                ),
              )}
              <Link href={builderHref} className="flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-border py-3.5 text-[13px] font-medium text-muted-foreground outline-none hover:border-primary hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
                <Plus className="size-4" aria-hidden /> Add block
              </Link>
            </>
          ) : (
            <p className="py-16 text-center text-sm text-muted-foreground">Add a module and a lesson in the outline to start writing.</p>
          )}
        </section>

        <aside className="flex w-full flex-col gap-3.5 rounded-2xl border border-border bg-card p-4.5 lg:w-75 lg:shrink-0" aria-label="Studio assistant">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary-tint text-primary">
              <Sparkles className="size-3.75" aria-hidden />
            </span>
            <h2 className="text-[15px] font-semibold text-foreground">Studio assistant</h2>
          </div>
          {block && !bodyOf(block).trim() && (
            <button type="button" disabled={asking !== null} onClick={() => void ask("write")} className="flex w-fit items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
              {asking === "write" ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Sparkles className="size-3.5" aria-hidden />} Write this lesson with AI
            </button>
          )}
          <div className="flex flex-wrap gap-1.5">
            {ACTIONS.map((a) => (
              <button key={a.id} type="button" disabled={!block || !bodyOf(block).trim() || asking !== null} onClick={() => void ask(a.id)} className="flex items-center gap-1.25 rounded-full border border-border px-2.5 py-1.5 text-xs font-medium text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60">
                {asking === a.id ? <Loader2 className="size-3 animate-spin text-primary" aria-hidden /> : <Sparkles className="size-3 text-primary" aria-hidden />} {a.label}
              </button>
            ))}
          </div>
          <div aria-live="polite" className="contents">
            {assistError && <p role="alert" className="text-xs text-destructive">{assistError}</p>}
            {suggestion && (
              <div className="flex flex-col gap-2.5 rounded-xl bg-primary-tint p-3.5">
                <p className="text-[13px] leading-4.75 text-foreground">
                  {suggestion.action === "write" ? "Written by AI" : ACTIONS.find((a) => a.id === suggestion.action)?.label}: about {suggestion.estimatedMinutes} min. Apply this version?
                </p>
                <p className="line-clamp-4 rounded-lg bg-card/60 p-2.5 text-xs leading-4.5 text-muted-foreground">{plain(suggestion.proposedBodyHtml)}</p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => void accept()}>
                    Accept
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setSuggestion(null)}>
                    Dismiss
                  </Button>
                </div>
              </div>
            )}
          </div>
          <h3 className="text-[13px] font-semibold text-foreground">Quality checks</h3>
          {review.outlineApproval && <p className="border-t border-border pt-3.5 text-xs text-muted-foreground">The checks start once the lessons are written.</p>}
          <ul className="flex flex-col gap-3 border-t border-border pt-3.5" hidden={review.outlineApproval}>
            {review.checks.map((c) => (
              <li key={c.id} className="flex items-start gap-2.5">
                <span className="mt-px shrink-0">{checkIcon(c)}</span>
                {c.lessonId ? (
                  <button type="button" onClick={() => setSelected(c.lessonId)} className="rounded text-left text-xs leading-4.5 text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                    {c.message}
                  </button>
                ) : (
                  <p className="text-xs leading-4.5 text-foreground">{c.message}</p>
                )}
              </li>
            ))}
          </ul>
          {pictures.length > 0 && (
            <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => setPicturesOpen(true)}>
              Add pictures ({pictures.length})
            </Button>
          )}
          <p hidden={review.outlineApproval} className={cn("rounded-[10px] p-3 text-xs font-medium", blockers ? "bg-destructive-tint text-destructive" : warnings ? "bg-warning-tint text-warning" : "bg-success-tint text-success")}>
            {blockers ? `Fix ${blockers} ${blockers === 1 ? "problem" : "problems"} before publishing` : warnings ? `Fix ${warnings} ${warnings === 1 ? "warning" : "warnings"} before publishing` : "Ready to publish"}
          </p>
        </aside>
      </div>

      <PicturesToAdd courseId={courseId} items={pictures} open={picturesOpen} onOpenChange={setPicturesOpen} onChanged={load} />
      <PublishDialog open={publishOpen} onOpenChange={setPublishOpen} courseId={courseId} title={review.title} onOpenLesson={setSelected} onPublished={(r) => { setPublished(`Published as version ${r.version}${r.emailedCount ? ` · ${r.emailedCount} people were emailed` : ""}.`); setTimeout(() => setPublishOpen(false), 1200); void load(); }} />
      </div>
    </div>
  );
}
