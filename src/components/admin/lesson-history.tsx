"use client";

import { useState } from "react";
import { History, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

type Version = { id: string; reason: "ai_write" | "ai_block" | "restore"; title: string; createdAt: string; blockCount: number; preview: string };

const WHY: Record<Version["reason"], string> = {
  ai_write: "Before the AI wrote the lesson again",
  ai_block: "Before the AI wrote a block again",
  restore: "Before an earlier version was put back",
};

// Earlier states of a lesson. The server keeps one each time the AI replaces text, so an author can go back.
export function LessonHistory({ moduleId, lessonId, disabled, onRestored }: { moduleId: string; lessonId: string; disabled?: boolean; onRestored: () => void }) {
  const { authFetch } = useAuth();
  const [open, setOpen] = useState(false);
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const base = `/modules/${moduleId}/lessons/${lessonId}/versions`;

  async function show(next: boolean) {
    setOpen(next);
    if (!next) return;
    setError(null);
    setVersions(null);
    try {
      setVersions(await authFetch<Version[]>(base));
    } catch {
      setError("Could not load the earlier versions.");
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
        <Button variant="outline" size="sm" disabled={disabled}>
          <History aria-hidden /> Earlier versions
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Earlier versions</DialogTitle>
          <DialogDescription>Saved before the AI replaced text. Putting one back saves what you have now, so you can undo it.</DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {!versions && !error && <div className="h-24 skeleton rounded-lg" aria-busy aria-label="Loading versions" />}
        {versions?.length === 0 && <p className="text-sm text-muted-foreground">Nothing saved yet. A version appears when the AI writes over this lesson.</p>}
        <ul className="flex max-h-96 flex-col gap-3 overflow-y-auto">
          {versions?.map((v) => (
            <li key={v.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-foreground">{WHY[v.reason]}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(v.createdAt).toLocaleString()} · {v.blockCount} {v.blockCount === 1 ? "block" : "blocks"}
                </p>
                {v.preview && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{v.preview}</p>}
              </div>
              <Button size="sm" variant="secondary" disabled={working !== null} onClick={() => void restore(v.id)}>
                {working === v.id && <Loader2 className="animate-spin" aria-hidden />} Put back
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
