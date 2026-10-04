"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Check, Lock } from "lucide-react";
import type { OnboardingState, OnboardingStep } from "@/types/proposed";
import { PageFrame } from "@/components/page-frame";
import { TopBar } from "@/components/top-bar";
import { cn } from "@/lib/utils";

// Figma "Admin · First-run onboarding" (83:821): shown instead of the dashboard for a new company until the
// three steps are done or the admin skips. The step in front is the first one not done; later ones stay locked.

const COPY: Record<OnboardingStep, { title: string; text: string; minutes: number; action?: { label: string; href: string } }> = {
  add_team: { title: "Add your team", text: "Invite people one by one or from a CSV file.", minutes: 3, action: { label: "Add people", href: "/admin/people" } },
  pick_course: {
    title: "Pick a first course",
    text: "Start with a ready-made course from the catalog, or let Course Studio draft one from a document.",
    minutes: 4,
    action: { label: "Browse catalog", href: "/catalog" },
  },
  assign: { title: "Assign it", text: "Choose people or a team and a due date. They get an email within a minute.", minutes: 3, action: { label: "Assign course", href: "/admin/assignments" } },
};

export function Onboarding({ state, now, onSkip }: { state: OnboardingState; now: Date | null; onSkip: () => Promise<void> }) {
  const [skipping, setSkipping] = useState(false);
  const [failed, setFailed] = useState(false);
  const done = state.steps.filter((s) => s.done).length;
  const activeIndex = state.steps.findIndex((s) => !s.done);
  const minutesLeft = state.steps.filter((s) => !s.done).reduce((n, s) => n + COPY[s.step].minutes, 0);

  async function skip() {
    setSkipping(true);
    setFailed(false);
    try {
      await onSkip();
    } catch {
      setFailed(true);
      setSkipping(false);
    }
  }

  return (
    <PageFrame>
      <TopBar now={now ?? undefined} />
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold tracking-wide text-primary">WELCOME</p>
          <h1 className="text-[28px] leading-tight font-bold text-foreground">Let us get your first course to your team</h1>
          <p className="max-w-180 text-sm text-muted-foreground">Three steps, about 10 minutes. You can leave and come back, we remember where you stopped.</p>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-semibold whitespace-nowrap text-foreground">
            {done} of {state.steps.length} done
          </p>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={state.steps.length} aria-label="Setup progress">
            <div className="h-full rounded-full bg-primary" style={{ width: `${(done / state.steps.length) * 100}%` }} />
          </div>
          <p className="text-xs whitespace-nowrap text-muted-foreground">~{minutesLeft} min left</p>
        </div>

        <ol className="flex flex-col gap-6">
          {state.steps.map((s, i) => {
            const copy = COPY[s.step];
            const isDone = s.done;
            const active = i === activeIndex;
            const result = isDone
              ? s.step === "add_team" && state.invites.sent > 0
                ? `${s.result ?? `${state.invites.sent} people invited`}. ${state.invites.accepted} have accepted, ${state.invites.pending} are pending.`
                : (s.result ?? copy.text)
              : copy.text;
            return (
              <li
                key={s.step}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex flex-col items-start gap-4 rounded-xl p-6 sm:flex-row sm:items-center",
                  active ? "border-2 border-primary bg-card" : isDone ? "border border-border bg-card" : "border border-border bg-muted text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-full",
                    isDone ? "bg-success text-primary-foreground" : active ? "border border-border bg-primary-tint text-primary" : "border border-border bg-background text-muted-foreground",
                  )}
                >
                  {isDone ? <Check className="size-4.5" strokeWidth={2.5} aria-hidden /> : active ? <BookOpen className="size-5" strokeWidth={1.75} aria-hidden /> : <Lock className="size-5" strokeWidth={1.75} aria-hidden />}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h2 className={cn("text-base font-semibold", !isDone && !active ? "" : "text-foreground")}>
                    {i + 1}  {copy.title}
                  </h2>
                  <p className="max-w-140 text-[13px] leading-snug text-muted-foreground">{result}</p>
                </div>
                {isDone && <span className="text-xs font-semibold text-success">Done</span>}
                {active && copy.action && (
                  <Link href={copy.action.href} className="flex h-9 shrink-0 items-center rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50">
                    {copy.action.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>

        <p className="flex items-center gap-2 text-[13px]">
          <span className="text-muted-foreground">Prefer your own material?</span>
          <Link href="/admin/courses" className="font-semibold text-primary hover:underline">
            Open Course Studio
          </Link>
        </p>
        <p className="text-xs text-muted-foreground">
          <button type="button" onClick={skip} disabled={skipping} className="underline-offset-2 outline-none hover:underline focus-visible:underline disabled:opacity-60">
            Skip setup
          </button>
          {"  ·  "}
          <button type="button" onClick={skip} disabled={skipping} className="underline-offset-2 outline-none hover:underline focus-visible:underline disabled:opacity-60">
            Show me around instead
          </button>
          {failed && <span className="ml-3 text-destructive">Couldn&rsquo;t save that. Try again.</span>}
        </p>
      </div>
    </PageFrame>
  );
}
