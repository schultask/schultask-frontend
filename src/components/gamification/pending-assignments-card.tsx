import Link from "next/link";
import type { AssignmentTarget } from "@/types/shared";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" });

function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return "No due date";
  return `Due ${DATE_FORMATTER.format(new Date(dueDate))}`;
}

// The learner-facing equivalent of Figma's "Assessment" widget ("Track all
// pending assessment here") — real data from GET /assignments/me (already
// existed, already typed, previously only used on the course-detail page),
// not a fabricated marks/scores list (this schema has no assessment-scoring
// concept). "Pending" = no enrollment completion yet; a completed course's
// assignment isn't something to act on anymore.
export function PendingAssignmentsCard({ targets }: { targets: AssignmentTarget[] }) {
  const pending = targets.filter((t) => t.assignment.course.status === "published");

  return (
    <Card className="gap-0 overflow-hidden rounded-xl p-0 shadow-sm">
      <CardHeader className="border-b border-border px-4 py-4">
        <CardTitle className="text-base font-medium">Assignments</CardTitle>
        <CardDescription>Courses assigned to you.</CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        {pending.length === 0 && (
          <p className="px-4 py-6 text-sm text-muted-foreground">Nothing assigned right now.</p>
        )}
        {pending.map((target) => (
          <div
            key={target.assignmentId}
            className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 last:border-b-0"
          >
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="truncate text-sm font-medium text-foreground">{target.assignment.course.title}</span>
              <span className="text-xs text-muted-foreground">{formatDueDate(target.assignment.dueDate)}</span>
            </div>
            <Button asChild size="sm" className="shrink-0 rounded-full">
              <Link href="/courses">View</Link>
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
