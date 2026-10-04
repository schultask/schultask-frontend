import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import type { EnrollmentSummary } from "@/types/proposed";
import { CourseCover } from "@/components/course-cover";
import { formatDay } from "@/lib/learner-data";
import { cn } from "@/lib/utils";

// Figma "Course card" (50:1704): cover, status chip + size, title, progress, due / finished date.
const STATUS = {
  in_progress: { label: "In progress", chip: "bg-primary-tint text-primary", bar: "bg-primary" },
  not_started: { label: "Not started", chip: "bg-secondary text-muted-foreground", bar: "bg-primary" },
  completed: { label: "Completed", chip: "bg-success-tint text-success", bar: "bg-success" },
} as const;

export function LearnerCourseCard({ enrollment: e }: { enrollment: EnrollmentSummary }) {
  const status = STATUS[e.status];
  const { lessonCount, durationMinutes } = e.course;
  const footer =
    e.status === "completed" && e.completedAt
      ? `Finished ${formatDay(e.completedAt.slice(0, 10))}`
      : e.dueDate
        ? `Due ${formatDay(e.dueDate)}`
        : "No due date";
  return (
    <Link
      href={`/courses/${e.id}`}
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <CourseCover id={e.course.id} className="h-28 w-full shrink-0" />
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", status.chip)}>{status.label}</span>
          {lessonCount > 0 && (
            <span className="text-xs text-muted-foreground">
              {lessonCount} lessons · {durationMinutes} min
            </span>
          )}
        </div>
        <p className="text-lg font-semibold tracking-tight text-foreground">{e.course.title}</p>
        <div className="flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
            <div className={cn("h-full rounded-full", status.bar)} style={{ width: `${Math.max(e.progressPct, 1)}%` }} />
          </div>
          <span className="text-xs font-medium text-muted-foreground">{e.progressPct}%</span>
        </div>
        <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <Calendar className="size-3.5" strokeWidth={1.75} aria-hidden />
          <span>{footer}</span>
          <span className="flex-1" />
          <ArrowRight className="size-4 text-primary" strokeWidth={1.75} aria-hidden />
        </div>
      </div>
    </Link>
  );
}
