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
 * Status of every lesson: the server's status, plus lessons finished in this session. Modules unlock in order,
 * so a "locked" lesson opens as soon as every earlier module is complete.
 */
export function lessonStatuses(view: LearnerCourseView, doneIds: ReadonlySet<string>): Record<string, LessonStatus> {
  const out: Record<string, LessonStatus> = {};
  let earlierDone = true;
  for (const mod of view.course.modules) {
    for (const lesson of mod.lessons) {
      let status: LessonStatus = doneIds.has(lesson.id) ? "completed" : (view.lessonMeta[lesson.id]?.status ?? "not_started");
      if (status === "locked" && earlierDone) status = "not_started";
      out[lesson.id] = status;
    }
    earlierDone = earlierDone && mod.lessons.every((l) => out[l.id] === "completed");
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

// A "continue" block splits a lesson into groups. Group 0 is open from the start and each press opens the next one,
// so a block's group is the number of continue blocks before it. A continue block belongs to the group it closes.
export const isContinue = (block: LessonBlock) => block.type === "text" && textJson(block).variant === "continue";

export function gateGroups(blocks: LessonBlock[]): number[] {
  let group = 0;
  return blocks.map((block) => {
    const mine = group;
    if (isContinue(block)) group++;
    return mine;
  });
}

export const KIND_LABEL = { video: "Video", reading: "Reading", quiz: "Quiz" } as const;

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
