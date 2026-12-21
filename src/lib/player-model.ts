import type { CourseModule, Lesson, LessonBlock } from "@/types/shared";
import type { LearnerCourseView, LessonStatus, TextBlockJson } from "@/types/proposed";

export type FlatLesson = { lesson: Lesson; module: CourseModule; moduleIndex: number; index: number };

export function flattenLessons(modules: CourseModule[]): FlatLesson[] {
  const out: FlatLesson[] = [];
  modules.forEach((module, moduleIndex) =>
    module.lessons.forEach((lesson) => out.push({ lesson, module, moduleIndex, index: out.length })),
  );
  return out;
}

/**
 * Status of every lesson: the server's status, plus lessons finished in this session. Lessons open one after the
 * other, so a "locked" lesson opens as soon as every earlier required lesson is complete.
 */
export function lessonStatuses(view: LearnerCourseView, doneIds: ReadonlySet<string>): Record<string, LessonStatus> {
  const out: Record<string, LessonStatus> = {};
  let earlierDone = true;
  for (const mod of view.course.modules) {
    for (const lesson of mod.lessons) {
      let status: LessonStatus = doneIds.has(lesson.id) ? "completed" : (view.lessonMeta[lesson.id]?.status ?? "not_started");
      if (status === "locked" && earlierDone) status = "not_started";
      out[lesson.id] = status;
      if (view.lessonMeta[lesson.id]?.required !== false && status !== "completed") earlierDone = false;
    }
  }
  return out;
}

export const firstOpenLessonId = (flat: FlatLesson[], statuses: Record<string, LessonStatus>) =>
  flat.find((f) => statuses[f.lesson.id] !== "completed" && statuses[f.lesson.id] !== "locked")?.lesson.id ?? null;

export const sortedBlocks = (lesson: Lesson): LessonBlock[] => [...lesson.blocks].sort((a, b) => a.sortOrder - b.sortOrder);

export function textJson(block: LessonBlock): TextBlockJson {
  const json = block.contentJson;
  return json && typeof json === "object" && !Array.isArray(json) ? (json as TextBlockJson) : {};
}

export const KIND_LABEL = { video: "Video", reading: "Reading", quiz: "Quiz" } as const;

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
