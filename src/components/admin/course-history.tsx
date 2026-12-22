"use client";

import { useState } from "react";
import { History, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

type Snapshot = { id: string; reason: "ai_regenerate" | "restore"; title: string; createdAt: string; moduleCount: number; lessonCount: number };

const WHY: Record<Snapshot["reason"], string> = {
  ai_regenerate: "Before the AI wrote the course again",
  restore: "Before an earlier outline was put back",
};

// Earlier states of a whole draft course. The server keeps one each time the AI writes the course again.
export function CourseHistory({ courseId, onRestored }: { courseId: string; onRestored: () => void }) {
  const { authFetch } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Snapshot[] | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const base = `/courses/${courseId}/snapshots`;

  async function show(next: boolean) {
    setOpen(next);
    if (!next) return;
    setError(null);
    setItems(null);
    try {
      setItems(await authFetch<Snapshot[]>(base));
    } catch {
      setError("Could not load the earlier outlines.");
    }
  }

  async function restore(id: string) {
    setWorking(id);
    setError(null);
    try {
      await authFetch(`${base}/${id}/restore`, { method: "POST" });
      setOpen(false);
      onRestored();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not put this version back.");
    }
    setWorking(null);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => void show(v)}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <History aria-hidden /> Earlier outlines
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Earlier outlines</DialogTitle>
          <DialogDescription>The whole course as it was before the AI wrote it again. Putting one back saves what you have now, so you can undo it.</DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!items && !error && <div className="h-24 skeleton rounded-lg" aria-busy aria-label="Loading outlines" />}
        {items?.length === 0 && <p className="text-sm text-muted-foreground">Nothing saved yet. One appears when the AI writes this course again.</p>}
        <ul className="flex max-h-96 flex-col gap-3 overflow-y-auto">
          {items?.map((s) => (
            <li key={s.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-foreground">{WHY[s.reason]}</p>
                <p className="truncate text-xs text-muted-foreground">{s.title}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(s.createdAt).toLocaleString()} · {s.moduleCount} modules · {s.lessonCount} lessons
                </p>
              </div>
              <Button size="sm" variant="secondary" disabled={working !== null} onClick={() => void restore(s.id)}>
                {working === s.id && <Loader2 className="animate-spin" aria-hidden />} Put back
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
