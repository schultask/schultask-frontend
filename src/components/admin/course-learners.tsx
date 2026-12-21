"use client";

import { useCallback, useEffect, useState } from "react";
import type { CourseEnrollmentRow } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Target = { enrollmentId: string; learner: string; blockId: string; lessonTitle: string };

// Learners of a course that have a quiz with an attempt limit, and a way to give them more attempts.
// Renders nothing when no quiz has a limit, or when the server keeps named results from this person
// (a manager needs "managers see named results" switched on).
export function CourseLearners({ courseId }: { courseId: string }) {
  const { authFetch } = useAuth();
  const [rows, setRows] = useState<CourseEnrollmentRow[] | null>(null);
  const [target, setTarget] = useState<Target | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(await authFetch<CourseEnrollmentRow[]>(`/courses/${courseId}/enrollments`));
    } catch {
      setRows(null);
    }
  }, [authFetch, courseId]);

  useEffect(() => {
    void load();
  }, [load]);

  const limited = (rows ?? []).filter((r) => r.quizzes.length > 0);
  if (limited.length === 0) return null;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Quiz attempts</CardTitle>
          <CardDescription>Learners who used their attempts can get more.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {limited.map((r) => (
            <div key={r.id} className="flex flex-col gap-1.5 border-t border-border pt-3 first:border-0 first:pt-0">
              <p className="text-[13px] font-bold text-foreground">{r.user.name}</p>
              {r.quizzes.map((q) => (
                <div key={q.blockId} className="flex flex-wrap items-center justify-between gap-2">
                  <p className="min-w-0 text-xs text-muted-foreground">
                    {q.lessonTitle} · {q.used} of {q.limit}
                  </p>
                  <Button
                    size="sm"
                    variant={q.used >= q.limit ? "default" : "outline"}
                    onClick={() => setTarget({ enrollmentId: r.id, learner: r.user.name, blockId: q.blockId, lessonTitle: q.lessonTitle })}
                  >
                    More attempts
                  </Button>
                </div>
              ))}
            </div>
          ))}
        </CardContent>
      </Card>
      <GrantDialog courseId={courseId} target={target} onClose={() => setTarget(null)} onDone={load} />
    </>
  );
}

function GrantDialog({ courseId, target, onClose, onDone }: { courseId: string; target: Target | null; onClose: () => void; onDone: () => Promise<void> }) {
  const { authFetch } = useAuth();
  const [extra, setExtra] = useState(1);
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");

  async function grant() {
    if (!target) return;
    setState("saving");
    try {
      await authFetch(`/courses/${courseId}/enrollments/${target.enrollmentId}/quiz-attempt-grants`, {
        method: "POST",
        body: { blockId: target.blockId, extraAttempts: extra, ...(reason.trim() ? { reason: reason.trim() } : {}) },
      });
      await onDone();
      setExtra(1);
      setReason("");
      setState("idle");
      onClose();
    } catch {
      setState("error");
    }
  }

  return (
    <Dialog open={!!target} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-92.5 gap-5 p-6 sm:max-w-92.5">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold">Give more attempts</DialogTitle>
          <DialogDescription>
            {target?.learner} · {target?.lessonTitle}. The grant is recorded in the audit log.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="grant-extra">Extra attempts (1 to 10)</Label>
          <Input id="grant-extra" type="number" min={1} max={10} step={1} value={extra} onChange={(e) => setExtra(Math.min(10, Math.max(1, Math.floor(Number(e.target.value)) || 1)))} className="w-28" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="grant-reason">Reason (optional)</Label>
          <Input id="grant-reason" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        {state === "error" && <p role="alert" className="text-[13px] text-destructive">Couldn&apos;t give more attempts. Try again.</p>}
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={state === "saving"}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={grant} disabled={state === "saving"}>
            Give {extra} more
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
