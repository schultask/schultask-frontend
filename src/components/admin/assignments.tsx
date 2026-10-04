"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Plus } from "lucide-react";
import type { AssignmentRow, AssignmentStatus } from "@/types/proposed";
import type { Course } from "@/types/shared";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { PageFrame, Reveal } from "@/components/page-frame";
import { TableSkeleton } from "@/components/skeletons";
import { cn } from "@/lib/utils";
import { AssignDialog } from "./assign-dialog";
import { PctBar, dayLabel } from "./parts";

// Figma "Admin · Assignments" (38:1770). Today's GET /assignments returns bare assignments with a target list and
// no course title or completion, so those rows are filled in from /courses and show no progress.

type Row = Omit<AssignmentRow, "completionPct" | "target" | "status" | "overdueCount"> &
  Partial<Pick<AssignmentRow, "completionPct" | "overdueCount">> & { target: { label: string; memberCount: number }; status?: AssignmentStatus };
type Legacy = { id: string; courseId: string; dueDate: string | null; createdAt: string; targets?: unknown[] };

function normalize(res: unknown, courses: Course[]): Row[] {
  const list = (Array.isArray(res) ? res : ((res as { items?: unknown[] })?.items ?? [])) as (AssignmentRow | Legacy)[];
  return list.map((a) =>
    "target" in a
      ? a
      : {
          id: a.id,
          courseId: a.courseId,
          courseTitle: courses.find((c) => c.id === a.courseId)?.title ?? "Course",
          target: { label: "Individuals", memberCount: a.targets?.length ?? 0 },
          dueDate: a.dueDate,
          createdAt: a.createdAt,
        },
  );
}

/** One badge per row: the server's status plus whether anyone has started. */
function badge(r: Row) {
  if (r.status === "completed") return { label: "Completed", cls: "bg-success text-primary-foreground" };
  if (r.status === "overdue") return { label: "Overdue", cls: "bg-destructive text-primary-foreground" };
  if (r.completionPct === undefined) return null;
  return r.completionPct === 0 ? { label: "Not started", cls: "border border-border text-foreground" } : { label: "In progress", cls: "bg-secondary text-secondary-foreground" };
}

const COLS = "grid grid-cols-[minmax(200px,280px)_260px_130px_200px_120px] items-center";

function AssignmentsHead({ action }: { action: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
      <div className="flex flex-col gap-0.5">
        <h1 className="text-2xl font-semibold text-foreground">Assignments</h1>
        <p className="text-sm text-muted-foreground">Who has to complete what, and by when.</p>
      </div>
      {action}
    </header>
  );
}

// Same view the page shows while its data loads; also the route's loading.tsx and the sign-in gap.
export function AssignmentsLoading() {
  return (
    <PageFrame className="gap-6">
      <AssignmentsHead action={<Button className="h-9" disabled><Plus aria-hidden /> Assign course</Button>} />
      <TableSkeleton label="Loading assignments" />
    </PageFrame>
  );
}

export function AdminAssignments() {
  const { authFetch } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [dialog, setDialog] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [res, courses] = await Promise.all([authFetch<unknown>("/assignments"), authFetch<Course[]>("/courses").catch(() => [] as Course[])]);
      setRows(normalize(res, courses));
    } catch {
      setRows(null);
      setFailed(true);
    }
  }, [authFetch]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <PageFrame className="gap-6">
      <AssignmentsHead action={<Button className="h-9" onClick={() => setDialog(true)}><Plus aria-hidden /> Assign course</Button>} />

      <div>
        {failed ? (
          <div role="alert" className="flex flex-col items-center gap-3 rounded-[10px] border border-border bg-card px-6 py-12 text-center">
            <AlertCircle className="size-6 text-destructive" aria-hidden />
            <p className="text-sm text-foreground">Assignments did not load.</p>
            <Button variant="outline" onClick={load}>
              Try again
            </Button>
          </div>
        ) : (
          <Reveal ready={!!rows} skeleton={<TableSkeleton label="Loading assignments" />}>
            {!rows ? null : rows.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-[10px] border border-dashed border-border px-6 py-12 text-center">
            <p className="text-sm text-muted-foreground">Nothing is assigned yet.</p>
            <Button onClick={() => setDialog(true)}>Assign a course</Button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
            <div className="min-w-[1010px]">
              <div className={cn(COLS, "border-b border-border px-4 py-2.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase")}>
                <span>Course</span>
                <span>Assigned to</span>
                <span>Due</span>
                <span>Completion</span>
                <span>Status</span>
              </div>
              {rows.map((r) => {
                const b = badge(r);
                return (
                  <div key={r.id} className={cn(COLS, "border-b border-border px-4 py-3 last:border-b-0")}>
                    <span className="pr-3 text-sm font-medium text-foreground">{r.courseTitle}</span>
                    <span className="text-sm text-foreground">
                      {r.target.label} · {r.target.memberCount} {r.target.memberCount === 1 ? "person" : "people"}
                    </span>
                    <span className={cn("text-sm", r.status === "overdue" ? "text-destructive" : "text-muted-foreground")}>{r.dueDate ? dayLabel(r.dueDate) : "No due date"}</span>
                    <span className="text-sm text-muted-foreground">{r.completionPct === undefined ? "–" : <PctBar pct={r.completionPct} />}</span>
                    <span>{b && <span className={cn("inline-flex h-6 items-center rounded-full px-3 text-xs font-semibold", b.cls)}>{b.label}</span>}</span>
                  </div>
                );
              })}
            </div>
          </div>
            )}
          </Reveal>
        )}
      </div>

      <AssignDialog open={dialog} onOpenChange={setDialog} onAssigned={() => void load()} />
    </PageFrame>
  );
}
