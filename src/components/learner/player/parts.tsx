"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LessonMeta, LessonNote } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { KIND_LABEL } from "@/lib/player-model";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const chip = "h-6 px-3 text-xs font-semibold";

export type LessonChip = { label: string; tone: "outline" | "primary" | "secondary" };

// `compact` is for a lesson shown as fixed pages: the title and tags share one row and the trail is left out.
export function LessonHeader({ crumbs, title, chips, className, compact }: { crumbs: string; title: string; chips?: LessonChip[]; className?: string; compact?: boolean }) {
  return (
    <header className={cn("flex flex-col gap-3.5", compact && "shrink-0 flex-row flex-wrap items-center gap-x-4 gap-y-2", className)}>
      {!compact && <p className="hidden text-xs font-semibold text-muted-foreground sm:block">{crumbs}</p>}
      <h1 className={cn("text-xl leading-tight font-extrabold tracking-tight text-foreground", compact ? "sm:text-2xl" : "sm:text-[28px]")}>{title}</h1>
      {chips && chips.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <li key={c.label}>
              <Badge variant={c.tone === "outline" ? "outline" : c.tone === "primary" ? "default" : "secondary"} className={chip}>
                {c.label}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}

/** "Reading · 8 min", "Required", the authored tags, plus any extras. */
export function lessonChips(meta: LessonMeta | undefined, extra: string[] = []): LessonChip[] {
  if (!meta) return [];
  return [
    { label: `${KIND_LABEL[meta.kind]}${meta.durationMinutes > 0 ? ` · ${meta.durationMinutes} min` : ""}`, tone: "outline" },
    ...(meta.required ? [{ label: "Required", tone: "primary" as const }] : []),
    ...meta.tags.map((label) => ({ label, tone: "secondary" as const })),
    ...extra.map((label) => ({ label, tone: "secondary" as const })),
  ];
}

/**
 * The lesson note. `available` is false until the first load succeeds, so against a server without the
 * notes endpoint the notes UI simply never appears.
 */
export function useLessonNote(enrollmentId: string, lessonId: string) {
  const { authFetch } = useAuth();
  const [available, setAvailable] = useState(false);
  const [body, setBody] = useState("");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const path = `/enrollments/${enrollmentId}/lessons/${lessonId}/note`;

  useEffect(() => {
    if (!enrollmentId || !lessonId) return;
    let current = true;
    setAvailable(false);
    setBody("");
    setSaved("idle");
    authFetch<LessonNote>(path)
      .then((note) => {
        if (!current) return;
        setBody(note.body);
        setAvailable(true);
      })
      .catch(() => {});
    return () => {
      current = false;
      clearTimeout(timer.current);
    };
  }, [authFetch, path, enrollmentId, lessonId]);

  const change = useCallback(
    (next: string) => {
      setBody(next);
      setSaved("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        authFetch<LessonNote>(path, { method: "PUT", body: { body: next } })
          .then(() => setSaved("saved"))
          .catch(() => setSaved("error"));
      }, 800);
    },
    [authFetch, path],
  );

  return { available, body, saved, change };
}

export type LessonNoteState = ReturnType<typeof useLessonNote>;

export function NoteEditor({ note, className }: { note: LessonNoteState; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <textarea
        value={note.body}
        onChange={(e) => note.change(e.target.value)}
        rows={4}
        maxLength={4000}
        aria-label="Your notes for this lesson"
        placeholder="Add a note about this lesson…"
        className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      <p className="h-4 text-[11px] text-muted-foreground" aria-live="polite">
        {note.saved === "saving" ? "Saving…" : note.saved === "saved" ? "Saved" : note.saved === "error" ? "Couldn't save your note. Keep typing to retry." : ""}
      </p>
    </div>
  );
}
