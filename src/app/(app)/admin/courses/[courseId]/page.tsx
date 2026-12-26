"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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
import {
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  FileArchive,
  FileStack,
  GripVertical,
  ImagePlus,
  MessageSquareText,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { Course, CourseModule, Lesson, LessonContentType } from "@/types/shared";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { ApiError } from "@/lib/api";
import { downloadBlob } from "@/lib/download";
import { cn } from "@/lib/utils";
import { CONTENT_TYPES, CONTENT_TYPE_ICON, CONTENT_TYPE_LABEL, CONTENT_TYPE_TINT } from "@/lib/content-types";
import { RequireAuth } from "@/components/require-auth";
import { BuilderHeaderBar } from "@/components/builder-header-bar";
import { BuilderBreadcrumb } from "@/components/builder-breadcrumb";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ProtectedMedia } from "@/components/protected-media";
import { CourseCover } from "@/components/course-cover";
import { CourseLearners } from "@/components/admin/course-learners";
import { CourseRepeat } from "@/components/admin/course-repeat";
import { LockedEditButton } from "@/components/admin/course-lock";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type CourseWithModules = Course & { modules: CourseModule[] };

function CourseBreadcrumb({ current }: { current: string }) {
  return (
    <BuilderHeaderBar>
      <BuilderBreadcrumb trail={[{ label: current }]} />
    </BuilderHeaderBar>
  );
}

function CourseHeaderCover({
  course,
  busy,
  onUpload,
}: {
  course: CourseWithModules;
  busy: boolean;
  onUpload: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="group relative h-32 w-full overflow-hidden rounded-xl">
      {course.thumbnailKey ? (
        <ProtectedMedia
          type="image"
          src={`/courses/${course.id}/thumbnail`}
          alt={course.title}
          className="h-32 w-full object-cover"
        />
      ) : (
        <CourseCover id={course.id} className="flex h-32 w-full items-center justify-center rounded-xl" />
      )}
      <button
        type="button"
        disabled={busy}
        aria-label="Change course cover image"
        onClick={() => inputRef.current?.click()}
        className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/0 text-transparent opacity-0 transition-colors group-hover:bg-black/40 group-hover:text-white group-hover:opacity-100 focus-visible:bg-black/40 focus-visible:text-white focus-visible:opacity-100"
      >
        <ImagePlus className="size-4" />
        <span className="text-xs font-medium">Change cover</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function BuilderContent({ courseId }: { courseId: string }) {
  const { authFetch, authUpload, authFetchBlob } = useAuth();
  const router = useRouter();
  // Called unconditionally at the top, before the early returns below — a
  // hook can't be called only on some renders, and this component has two
  // (loading/error) that return before the module list even exists.
  const moduleDragSensors = useModuleDragSensors();
  const [course, setCourse] = useState<CourseWithModules | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const initializedExpansion = useRef(false);

  const load = useCallback(() => {
    return authFetch<CourseWithModules>(`/courses/${courseId}`)
      .then((data) => {
        setCourse(data);
        setTitle(data.title);
        setDescription(data.description ?? "");
        if (!initializedExpansion.current) {
          initializedExpansion.current = true;
          setExpandedModules(new Set(data.modules.filter((m) => m.lessons.length === 0).map((m) => m.id)));
        }
      })
      .catch(() => setError("Couldn't load this course."));
  }, [authFetch, courseId]);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That action failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function runReturning<T>(action: () => Promise<T>): Promise<T | undefined> {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      await load();
      return result;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That action failed. Try again.");
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  function toggleModule(id: string) {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleExportScorm() {
    if (!course) return;
    setExporting(true);
    setError(null);
    try {
      const blob = await authFetchBlob(`/courses/${courseId}/export/scorm12`);
      const safeTitle = course.title.replace(/[^a-zA-Z0-9-_ ]/g, "").trim() || "course";
      downloadBlob(blob, `${safeTitle}-scorm12.zip`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't export this course.");
    } finally {
      setExporting(false);
    }
  }

  if (error && !course) {
    return (
        <div className="flex flex-1 flex-col">
          <CourseBreadcrumb current="Error" />
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Link href="/admin/courses" className="text-sm text-primary hover:underline">
              Back to course builder
            </Link>
          </div>
        </div>
    );
  }

  if (!course) {
    return (
        <div className="flex flex-1 flex-col">
          <CourseBreadcrumb current="Loading…" />
          <div className="mx-auto w-full max-w-336 flex-1 space-y-4 p-4 sm:p-8">
            <div className="h-40 skeleton rounded-xl" />
            <div className="h-24 skeleton rounded-xl" />
          </div>
        </div>
    );
  }

  const modules = [...course.modules].sort((a, b) => a.sortOrder - b.sortOrder);

  const viewActions = (
    <>
      <Button variant="secondary" size="sm" asChild>
        <Link href={`/admin/courses/${courseId}/preview`} target="_blank" rel="noreferrer">
          <Eye />
          Preview
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="sm" disabled={exporting}>
            <Download />
            Export
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handleExportScorm}>
            <FileArchive />
            SCORM 1.2 (.zip)
          </DropdownMenuItem>
          <DropdownMenuItem disabled>
            <FileArchive />
            H5P — coming soon
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );

  // Learners started this course: it can be read, copied and assigned, but not edited.
  if (course.learnerStartedAt) {
    return (
      <div className="flex flex-1 flex-col">
        <CourseBreadcrumb current={course.title} />
        <div className="mx-auto flex w-full max-w-336 flex-col gap-8 p-4 sm:p-8 lg:flex-row lg:items-start">
          <div className="w-full min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusBadge status={course.status}>{course.status}</StatusBadge>
              <div className="flex items-center gap-2">
                {viewActions}
                <LockedEditButton courseId={courseId} />
              </div>
            </div>
            {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground">{course.title}</h1>
            {course.description && <p className="mt-1 text-sm text-muted-foreground">{course.description}</p>}
            <h2 className="mt-8 text-sm font-medium text-muted-foreground">Modules</h2>
            <div className="mt-3 flex flex-col gap-3">
              {modules.map((module) => (
                <Card key={module.id}>
                  <CardHeader>
                    <CardTitle>{module.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
                      {[...module.lessons].sort((a, b) => a.sortOrder - b.sortOrder).map((lesson) => (
                        <li key={lesson.id}>{lesson.title}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
          <aside className="flex w-full shrink-0 flex-col gap-4 lg:w-72">
            <CourseRepeat courseId={courseId} months={course.repeatEveryMonths ?? null} />
            <CourseLearners courseId={courseId} />
          </aside>
        </div>
      </div>
    );
  }

  const allExpanded = modules.length > 0 && modules.every((m) => expandedModules.has(m.id));

  function handleModuleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = modules.findIndex((m) => m.id === active.id);
    const newIndex = modules.findIndex((m) => m.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const order = arrayMove(modules, oldIndex, newIndex).map((m) => m.id);
    run(() => authFetch(`/courses/${courseId}/modules/reorder`, { method: "PATCH", body: { order } }));
  }

  async function addLessonToModule(module: CourseModule) {
    const created = await runReturning(() =>
      authFetch<Lesson>(`/modules/${module.id}/lessons`, {
        method: "POST",
        body: { title: "New lesson", sortOrder: module.lessons.length },
      }),
    );
    if (created) {
      setExpandedModules((prev) => new Set(prev).add(module.id));
      router.push(`/admin/courses/${courseId}/lessons/${created.id}`);
    }
  }

  // The "Course elements" panel's click-to-add: one action -> a new lesson,
  // pre-seeded with that content type, ready to edit. Drops into the last
  // module (creating a default one first if the course is still empty) —
  // simpler than the cross-panel drag-and-drop elearnio's own demo shows,
  // and good enough to get the same practical outcome.
  async function quickAddContent(type: LessonContentType) {
    setBusy(true);
    setError(null);
    try {
      let targetModule = modules.at(-1);
      if (!targetModule) {
        targetModule = await authFetch<CourseModule>(`/courses/${courseId}/modules`, {
          method: "POST",
          body: { title: "Content", sortOrder: 0 },
        });
      }
      const lesson = await authFetch<Lesson>(`/modules/${targetModule.id}/lessons`, {
        method: "POST",
        body: { title: `New ${CONTENT_TYPE_LABEL[type].toLowerCase()} lesson`, sortOrder: targetModule.lessons.length },
      });
      await authFetch(`/modules/${targetModule.id}/lessons/${lesson.id}/blocks`, {
        method: "POST",
        body: { type, sortOrder: 0 },
      });
      router.push(`/admin/courses/${courseId}/lessons/${lesson.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't add that content. Try again.");
      setBusy(false);
    }
  }

  return (
      <div className="flex flex-1 flex-col">
        <CourseBreadcrumb current={course.title} />
        <div className="mx-auto flex w-full max-w-336 flex-col gap-8 p-4 sm:p-8 lg:flex-row lg:items-start">
        <div className="w-full min-w-0 flex-1">
          <CourseHeaderCover
            course={course}
            busy={busy}
            onUpload={(file) => run(() => authUpload(`/courses/${courseId}/thumbnail`, file))}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <StatusBadge status={course.status}>{course.status}</StatusBadge>
              {course.aiGenerated && (
                <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
                  AI generated
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              {viewActions}
              {course.status === "draft" && (
                <Button
                  disabled={busy || modules.length === 0}
                  onClick={() => run(() => authFetch(`/courses/${courseId}/publish`, { method: "POST" }))}
                >
                  Publish
                </Button>
              )}
            </div>
          </div>

          {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => {
              if (title !== course.title) run(() => authFetch(`/courses/${courseId}`, { method: "PATCH", body: { title } }));
            }}
            disabled={busy}
            className="mt-4 h-auto border-none px-0 font-display text-2xl font-bold tracking-tight text-foreground shadow-none focus-visible:ring-0 dark:bg-transparent"
          />
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={() => {
              if (description !== (course.description ?? ""))
                run(() => authFetch(`/courses/${courseId}`, { method: "PATCH", body: { description } }));
            }}
            disabled={busy}
            rows={2}
            placeholder="What's this course about?"
            className="mt-1 resize-none border-none px-0 text-sm text-muted-foreground shadow-none focus-visible:ring-0 dark:bg-transparent"
          />

          <div className="mt-8 flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted-foreground">Modules</h2>
            {modules.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setExpandedModules(allExpanded ? new Set() : new Set(modules.map((m) => m.id)))
                }
              >
                {allExpanded ? "Collapse all" : "Expand all"}
              </Button>
            )}
          </div>

          <DndContext
            collisionDetection={closestCenter}
            sensors={moduleDragSensors}
            onDragEnd={handleModuleDragEnd}
          >
            <SortableContext items={modules.map((m) => m.id)} strategy={verticalListSortingStrategy}>
              <div className="mt-3 flex flex-col gap-3">
                {modules.map((module) => (
                  <ModuleRow
                    key={module.id}
                    courseId={courseId}
                    module={module}
                    busy={busy}
                    expanded={expandedModules.has(module.id)}
                    onToggle={() => toggleModule(module.id)}
                    onAddLesson={() => addLessonToModule(module)}
                    onOpenLesson={(lesson) => router.push(`/admin/courses/${courseId}/lessons/${lesson.id}`)}
                    run={run}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          <Card className="mt-4">
            <CardContent className="flex items-center gap-2">
              <Input
                placeholder="New module title"
                value={newModuleTitle}
                onChange={(e) => setNewModuleTitle(e.target.value)}
                disabled={busy}
              />
              <Button
                variant="secondary"
                disabled={busy || !newModuleTitle.trim()}
                onClick={async () => {
                  const created = await runReturning(() =>
                    authFetch<CourseModule>(`/courses/${courseId}/modules`, {
                      method: "POST",
                      body: { title: newModuleTitle, sortOrder: modules.length },
                    }),
                  );
                  if (created) {
                    setExpandedModules((prev) => new Set(prev).add(created.id));
                    setNewModuleTitle("");
                  }
                }}
              >
                <Plus />
                Add module
              </Button>
            </CardContent>
          </Card>
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-4 lg:w-72">
          <Card>
            <CardHeader>
              <CardTitle>Course elements</CardTitle>
              <CardDescription>Add a new piece of content of this type.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              {CONTENT_TYPES.map((type) => {
                const Icon = CONTENT_TYPE_ICON[type];
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={busy}
                    onClick={() => quickAddContent(type)}
                    className="flex min-w-0 flex-col items-start gap-2 rounded-lg border border-border bg-background p-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-50"
                  >
                    <span className={cn("flex size-8 items-center justify-center rounded-md", CONTENT_TYPE_TINT[type])}>
                      <Icon className="size-4" />
                    </span>
                    <span className="max-w-full text-[13px] font-medium break-words text-foreground">{type === "acknowledgement" ? "Acknowledge" : CONTENT_TYPE_LABEL[type]}</span>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {course.status === "draft" && (
            <>
            <Card>
              <CardHeader>
                <CardTitle>AI Course Studio</CardTitle>
                <CardDescription>
                  Edit this course in AI Course Studio: outline, lesson text, an AI assistant, quality checks and
                  publishing in one place.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="secondary" size="sm" asChild className="w-full">
                  <Link href={`/admin/studio/${courseId}`}>
                    <Sparkles />
                    Open AI Course Studio
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>AI Authoring</CardTitle>
                <CardDescription>Chat with an AI to build this course from what you know.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="secondary" size="sm" asChild className="w-full">
                  <Link href={`/admin/courses/${courseId}/ai-author`}>
                    <MessageSquareText />
                    Start conversation
                  </Link>
                </Button>
              </CardContent>
            </Card>
            </>
          )}

          <CourseRepeat courseId={courseId} months={course.repeatEveryMonths ?? null} />
          <CourseLearners courseId={courseId} />
        </aside>
        </div>
      </div>
  );
}

// A small distance threshold on the pointer sensor keeps a plain click (on
// the title input, the delete button, etc.) from being swallowed as a
// drag — only an actual drag gesture on the handle starts one. Kept as its
// own hook so both the module list and each module's lesson list build an
// identical sensor set without repeating the config inline.
function useModuleDragSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

// A lesson no longer has one content type chosen up front — its content is
// built as a block list on its own editor page (see
// app/admin/courses/[courseId]/lessons/[lessonId]/page.tsx), so adding a
// lesson here is just a title; the block-type picker lives on that page.
function AddLessonMenu({ busy, onAdd }: { busy: boolean; onAdd: () => void }) {
  return (
    <Button variant="secondary" size="sm" disabled={busy} onClick={onAdd}>
      <Plus />
      Add lesson
    </Button>
  );
}

function ModuleRow({
  courseId,
  module,
  busy,
  expanded,
  onToggle,
  onAddLesson,
  onOpenLesson,
  run,
}: {
  courseId: string;
  module: CourseModule;
  busy: boolean;
  expanded: boolean;
  onToggle: () => void;
  onAddLesson: () => void;
  onOpenLesson: (lesson: Lesson) => void;
  run: (action: () => Promise<unknown>) => Promise<void>;
}) {
  const { authFetch } = useAuth();
  const [title, setTitle] = useState(module.title);
  // Only re-fires when the server value itself changes (e.g. edited from
  // elsewhere), never while the user is mid-edit here — see the identical
  // pattern in LessonRow below.
  useEffect(() => setTitle(module.title), [module.title]);
  const lessons = [...module.lessons].sort((a, b) => a.sortOrder - b.sortOrder);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: module.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const lessonDragSensors = useModuleDragSensors();

  function handleLessonDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = lessons.findIndex((l) => l.id === active.id);
    const newIndex = lessons.findIndex((l) => l.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const order = arrayMove(lessons, oldIndex, newIndex).map((l) => l.id);
    run(() => authFetch(`/modules/${module.id}/lessons/reorder`, { method: "PATCH", body: { order } }));
  }

  return (
    <div ref={setNodeRef} style={style} className={cn(isDragging && "opacity-60")}>
      <Collapsible open={expanded} onOpenChange={onToggle} asChild>
        <Card className="py-0">
          <div className="flex items-center gap-2 p-4">
            <button
              type="button"
              aria-label="Reorder module"
              disabled={busy}
              className="touch-none text-muted-foreground/60 hover:text-muted-foreground active:cursor-grabbing"
              {...attributes}
              {...listeners}
            >
              <GripVertical className="size-4" />
            </button>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={expanded ? "Collapse module" : "Expand module"}>
                {expanded ? <ChevronDown /> : <ChevronRight />}
              </Button>
            </CollapsibleTrigger>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => {
                if (title !== module.title)
                  run(() => authFetch(`/courses/${courseId}/modules/${module.id}`, { method: "PATCH", body: { title } }));
              }}
              disabled={busy}
              className="flex-1 border-none shadow-none focus-visible:ring-1 dark:bg-transparent"
            />
            <Badge variant="secondary">{lessons.length} lesson{lessons.length === 1 ? "" : "s"}</Badge>
            <Button
              variant="ghost"
              size="icon"
              disabled={busy}
              aria-label="Delete module"
              onClick={() => run(() => authFetch(`/courses/${courseId}/modules/${module.id}`, { method: "DELETE" }))}
            >
              <Trash2 />
            </Button>
          </div>

          <CollapsibleContent>
            <div className="flex flex-col gap-1 border-t border-border px-4 pt-3 pb-4 pl-16">
              <DndContext collisionDetection={closestCenter} sensors={lessonDragSensors} onDragEnd={handleLessonDragEnd}>
                <SortableContext items={lessons.map((l) => l.id)} strategy={verticalListSortingStrategy}>
                  {lessons.map((lesson) => (
                    <LessonRow key={lesson.id} moduleId={module.id} lesson={lesson} busy={busy} onOpen={() => onOpenLesson(lesson)} run={run} />
                  ))}
                </SortableContext>
              </DndContext>

              <div className="mt-2">
                <AddLessonMenu busy={busy} onAdd={onAddLesson} />
              </div>
            </div>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
}

function LessonRow({
  moduleId,
  lesson,
  busy,
  onOpen,
  run,
}: {
  moduleId: string;
  lesson: Lesson;
  busy: boolean;
  onOpen: () => void;
  run: (action: () => Promise<unknown>) => Promise<void>;
}) {
  const { authFetch } = useAuth();
  const [title, setTitle] = useState(lesson.title);
  // Resyncs after e.g. a rename from inside the lesson editor page; only
  // fires when the server value actually changes, so mid-typing here is
  // never clobbered.
  useEffect(() => setTitle(lesson.title), [lesson.title]);
  const blockCount = lesson.blocks.length;

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: lesson.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div ref={setNodeRef} style={style} className={cn("flex items-center gap-2 rounded-md py-1", isDragging && "opacity-60")}>
      <button
        type="button"
        aria-label="Reorder lesson"
        disabled={busy}
        className="touch-none text-muted-foreground/50 hover:text-muted-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={busy}
        aria-label="Edit lesson content"
        onClick={onOpen}
        className="shrink-0 rounded-md bg-muted text-muted-foreground"
      >
        <FileStack />
      </Button>
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => {
          if (title !== lesson.title)
            run(() => authFetch(`/modules/${moduleId}/lessons/${lesson.id}`, { method: "PATCH", body: { title } }));
        }}
        disabled={busy}
        className="flex-1 border-none shadow-none focus-visible:ring-1 dark:bg-transparent"
      />
      <Badge variant="secondary" className="shrink-0">
        {blockCount === 0 ? "Empty" : `${blockCount} block${blockCount === 1 ? "" : "s"}`}
      </Badge>
      <Button
        variant="ghost"
        size="icon"
        disabled={busy}
        aria-label="Delete lesson"
        onClick={() => run(() => authFetch(`/modules/${moduleId}/lessons/${lesson.id}`, { method: "DELETE" }))}
      >
        <Trash2 />
      </Button>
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

export default function AdminCourseEditorPage() {
  const { courseId } = useParams<{ courseId: string }>();
  return (
    <RequireAuth>
      <RoleGate courseId={courseId} />
    </RequireAuth>
  );
}

function RoleGate({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  return isManagerOrAdmin(user) ? <BuilderContent courseId={courseId} /> : <NoAccess />;
}
