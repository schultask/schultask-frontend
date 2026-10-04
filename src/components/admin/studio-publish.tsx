"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, AlertTriangle } from "lucide-react";
import type { Language, PublishChecks, PublishRequest, PublishResponse } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { StateButton } from "@/components/ui/state-button";
import { cn } from "@/lib/utils";
import { dayLabel } from "./parts";

// Figma "Studio · Publish confirmation" (83:1379). The dialog asks the server for the checks, so a blocker
// (for example a quiz question with no correct answer) disables Publish and links to the exact lesson. The frame
// picks teams "in the next step"; here the teams are listed in the same dialog.

const LANG = (l: Language[]) => (l.length > 1 ? "German + English" : l[0] === "de" ? "German" : "English");
const plusDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

function Body({ courseId, title, onClose, onPublished, onOpenLesson }: { courseId: string; title: string; onClose: () => void; onPublished: (r: PublishResponse) => void; onOpenLesson: (id: string) => void }) {
  const { authFetch } = useAuth();
  const [checks, setChecks] = useState<PublishChecks | null>(null);
  const [failed, setFailed] = useState(false);
  const [visibility, setVisibility] = useState<"everyone" | "teams">("everyone");
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [assign, setAssign] = useState(false);
  const [due, setDue] = useState(plusDays(14));

  useEffect(() => {
    authFetch<PublishChecks>(`/courses/${courseId}/publish-checks`).then(setChecks).catch(() => setFailed(true));
  }, [authFetch, courseId]);

  const publish = useFeedbackAction(
    useCallback(async () => {
      const body: PublishRequest = { visibility, ...(visibility === "teams" && { teamIds }), assignNow: assign, ...(assign && due && { dueDate: due }) };
      onPublished(await authFetch<PublishResponse>(`/courses/${courseId}/publish`, { method: "POST", body }));
    }, [authFetch, courseId, visibility, teamIds, assign, due, onPublished]),
  );

  if (failed)
    return (
      <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
        <AlertCircle className="size-6 text-destructive" aria-hidden />
        <p className="text-sm text-foreground">We could not check the course. Nothing was published.</p>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    );
  if (!checks) return <div className="h-72 skeleton rounded-xl" aria-busy aria-label="Checking the course" />;

  const blockers = checks.checks.filter((c) => c.severity === "blocker");
  const warnings = checks.checks.filter((c) => c.severity === "warning");
  const reach = visibility === "everyone" ? checks.audience.everyoneCount : checks.audience.teams.filter((t) => teamIds.includes(t.id)).reduce((n, t) => n + t.memberCount, 0);
  const noTeams = visibility === "teams" && teamIds.length === 0;
  const s = checks.summary;
  const reason = blockers.length ? "Fix the problems above first." : noTeams ? "Pick at least one team." : undefined;
  const option = (id: "everyone" | "teams", label: string, text: string) => (
    <label className={cn("flex cursor-pointer items-center gap-3 rounded-[10px] p-3.5 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50", visibility === id ? "border-2 border-primary bg-primary-tint" : "border border-border bg-card")}>
      <input type="radio" name="visibility" className="sr-only" checked={visibility === id} onChange={() => setVisibility(id)} />
      <span aria-hidden className={cn("size-4.5 shrink-0 rounded-full bg-background", visibility === id ? "border-[5px] border-primary" : "border border-border")} />
      <span className="flex flex-col gap-0.5">
        <span className="text-[13px] font-semibold text-foreground">{label}</span>
        <span className="text-[11px] text-muted-foreground">{text}</span>
      </span>
    </label>
  );

  return (
    <>
      <DialogTitle className="text-xl font-bold">Publish “{title}”?</DialogTitle>
      <DialogDescription className="sr-only">Choose who can see the course and whether to assign it now.</DialogDescription>
      <div className="flex flex-wrap gap-2">
        {[`${s.moduleCount} modules`, `${s.durationMinutes} min`, `Quiz: ${s.quizPassMarkPct}% to pass`, LANG(s.languages)].map((t) => (
          <span key={t} className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            {t}
          </span>
        ))}
      </div>

      {(blockers.length > 0 || warnings.length > 0) && (
        <ul className="flex flex-col gap-2" aria-label="Checks">
          {blockers.map((c) => (
            <li key={c.id} role="alert" className="flex items-start gap-2 rounded-[10px] bg-destructive-tint p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                {c.message}{" "}
                {c.lessonId && (
                  <button type="button" onClick={() => (onOpenLesson(c.lessonId!), onClose())} className="font-semibold underline">
                    Open the lesson
                  </button>
                )}
              </span>
            </li>
          ))}
          {warnings.map((c) => (
            <li key={c.id} className="flex items-start gap-2 rounded-[10px] bg-warning-tint p-3 text-xs text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{c.message}. You can still publish.</span>
            </li>
          ))}
        </ul>
      )}

      <div role="radiogroup" aria-label="Who can see it" className="flex flex-col gap-2.5">
        <p className="text-xs font-semibold text-foreground">Who can see it</p>
        {option("everyone", `Everyone at your company (${checks.audience.everyoneCount})`, "Appears in their catalog. Nothing is assigned.")}
        {option("teams", "Only chosen teams", "Pick the teams below.")}
        {visibility === "teams" && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Teams">
            {checks.audience.teams.map((t) => {
              const on = teamIds.includes(t.id);
              return (
                <label key={t.id} className={cn("flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50", on ? "border-primary bg-primary-tint text-primary" : "border-border bg-card text-foreground")}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => setTeamIds((ids) => (on ? ids.filter((x) => x !== t.id) : [...ids, t.id]))} />
                  {t.name} · {t.memberCount}
                </label>
              );
            })}
          </div>
        )}
      </div>

      <label className="flex items-center gap-2.5 rounded-[10px] bg-muted p-3.5">
        <input type="checkbox" className="size-4 accent-primary" checked={assign} onChange={(e) => setAssign(e.target.checked)} />
        <span className="flex flex-col gap-0.5">
          <span className="text-[13px] font-semibold text-foreground">Assign right after publishing</span>
          <span className="text-[11px] text-muted-foreground">{assign ? `${due ? `Due ${dayLabel(due)} · ` : ""}${reach} people get an email` : "Nobody gets an email until you assign it."}</span>
        </span>
      </label>
      {assign && (
        <label className="flex items-center gap-3 text-xs font-medium text-foreground">
          Due date
          <input type="date" min={plusDays(0)} value={due} onChange={(e) => setDue(e.target.value)} className="h-9 rounded-lg border border-border bg-background px-3 text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" />
        </label>
      )}

      <p className="text-[11px] text-muted-foreground">After publishing, changes create a new version. Learners who started keep the old one until they finish.</p>
      {publish.state === "error" && (
        <p role="alert" className="text-sm text-destructive">
          The course was not published. Nothing was sent. Try again.
        </p>
      )}
      <div className="flex items-center justify-end gap-2.5">
        {reason && <p className="mr-auto text-xs text-muted-foreground">{reason}</p>}
        <Button variant="outline" className="w-25" onClick={onClose}>
          Cancel
        </Button>
        <StateButton className="w-42" state={publish.state} disabled={Boolean(reason)} labels={{ idle: "Publish", loading: "Publishing…", success: "Published" }} onClick={() => void publish.run()} />
      </div>
    </>
  );
}

export function PublishDialog({ open, onOpenChange, courseId, title, onPublished, onOpenLesson }: { open: boolean; onOpenChange: (o: boolean) => void; courseId: string; title: string; onPublished: (r: PublishResponse) => void; onOpenLesson: (id: string) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-130 gap-4.5 overflow-y-auto rounded-2xl p-7 sm:max-w-130">
        <Body courseId={courseId} title={title} onClose={() => onOpenChange(false)} onPublished={onPublished} onOpenLesson={onOpenLesson} />
      </DialogContent>
    </Dialog>
  );
}
