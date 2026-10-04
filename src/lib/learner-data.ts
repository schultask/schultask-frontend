import type { AssignmentTarget, Enrollment, EnrollmentWithCourseDetail } from "@/types/shared";
import type {
  EnrollmentSummary,
  LearnerCourseView,
  LessonKind,
  LessonMeta,
  LessonStatus,
} from "@/types/proposed";

// The learner pages are built for the proposed API (types/proposed.ts: due dates, next lesson, per-lesson
// status, …). The real backend does not send those fields yet, so every response goes through one of the
// functions below: fields that exist are used as they are, the rest are derived from what the real API does
// send, or left empty (counts of 0 mean "unknown" and the UI leaves them out). Nothing crashes on the old shape.

const dateOnly = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : null);

export function normalizeEnrollments(
  raw: (Enrollment | EnrollmentSummary)[],
  assignments: AssignmentTarget[],
): EnrollmentSummary[] {
  return raw.map((e) => {
    const full = "nextLesson" in e;
    const course = e.course as Partial<EnrollmentSummary["course"]> & Enrollment["course"];
    const fromAssignment = assignments.find((t) => t.assignment.courseId === e.courseId && t.assignment.dueDate);
    return {
      ...e,
      course: {
        ...course,
        category: course.category ?? "data_protection",
        difficulty: course.difficulty ?? "beginner",
        moduleCount: course.moduleCount ?? 0,
        lessonCount: course.lessonCount ?? 0,
        durationMinutes: course.durationMinutes ?? 0,
        languages: course.languages ?? [],
      },
      dueDate: full ? e.dueDate : dateOnly(fromAssignment?.assignment.dueDate),
      assignedBy: full ? e.assignedBy : null,
      completedLessonCount: full ? e.completedLessonCount : 0,
      nextLesson: full ? e.nextLesson : null,
      modules: full ? e.modules : [],
      certificateId: full ? e.certificateId : null,
      required: full ? e.required : true,
      certificateValidUntil: full ? e.certificateValidUntil : null,
    };
  });
}

const kindOf = (types: string[]): LessonKind =>
  types.includes("quiz") ? "quiz" : types.includes("video") ? "video" : "reading";

export function normalizeCourseView(
  raw: EnrollmentWithCourseDetail | LearnerCourseView,
  assignments: AssignmentTarget[],
): LearnerCourseView {
  if ("lessonMeta" in raw) return raw;
  const lessons = raw.course.modules.flatMap((m) => m.lessons);
  // Without server-side status, assume lessons are done in order and nothing is locked (today's behaviour).
  const done = Math.round((raw.progressPct / 100) * lessons.length);
  const lessonMeta: Record<string, LessonMeta> = {};
  lessons.forEach((lesson, i) => {
    const status: LessonStatus = i < done ? "completed" : i === done ? "in_progress" : "not_started";
    lessonMeta[lesson.id] = {
      kind: kindOf(lesson.blocks.map((b) => b.type)),
      durationMinutes: 0,
      status,
      required: true,
      tags: [],
      quiz: null,
    };
  });
  const fromAssignment = assignments.find((t) => t.assignment.courseId === raw.courseId && t.assignment.dueDate);
  return {
    ...raw,
    dueDate: dateOnly(fromAssignment?.assignment.dueDate),
    assignedBy: null,
    author: { id: raw.course.createdBy, name: "" },
    category: "data_protection",
    difficulty: "beginner",
    languages: [],
    topicTags: [],
    learningOutcomes: [],
    lessonMeta,
    currentLessonId: raw.progressPct >= 100 ? null : (lessons[Math.min(done, lessons.length - 1)]?.id ?? null),
    certificate: { available: raw.progressPct >= 100, requiredLessonCount: lessons.length, finalQuizPassMarkPct: null },
  };
}

// ── date-relative labels (computed in the browser, never sent by the server) ──

/** Whole days from today until `isoDate` (date only); negative once it has passed. */
export function daysUntil(isoDate: string, now = new Date()): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  const due = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((due - today) / 86_400_000);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "15 Oct" or, with the year, "15 Oct 2026". */
export function formatDay(isoDate: string, withYear = false): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}${withYear ? ` ${y}` : ""}`;
}

const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "4 October 2026" (certificates and the public verify page). */
export function formatLongDay(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return `${d} ${MONTHS_LONG[m - 1]} ${y}`;
}

export function daysLeftLabel(isoDate: string, now = new Date()): string {
  const n = daysUntil(isoDate, now);
  if (n < 0) return `${-n} ${-n === 1 ? "day" : "days"} overdue`;
  if (n === 0) return "due today";
  return `${n} ${n === 1 ? "day" : "days"} left`;
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** The enrollment to put in the hero: the newest one in progress, else the first not started. */
export function pickFeatured(enrollments: EnrollmentSummary[]): EnrollmentSummary | null {
  const inProgress = enrollments
    .filter((e) => e.status === "in_progress")
    .sort((a, b) => (b.startedAt ?? "").localeCompare(a.startedAt ?? ""));
  return inProgress[0] ?? enrollments.find((e) => e.status === "not_started") ?? null;
}
