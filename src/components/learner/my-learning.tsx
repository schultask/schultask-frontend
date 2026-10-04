"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import type { AssignmentTarget } from "@/types/shared";
import type { EnrollmentSummary } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { coursesLabel } from "@/lib/roles";
import { daysUntil, formatDay, normalizeEnrollments } from "@/lib/learner-data";
import { CourseCover } from "@/components/course-cover";
import { PageFrame, Reveal } from "@/components/page-frame";
import { TopBar } from "@/components/top-bar";
import { cn } from "@/lib/utils";

// Figma "Learner · My learning" (103:635). Everything assigned to the person, next deadline first.
// Behaviour follows the spec table beside the frame (103:1059): four tabs with live counts (the last one
// is remembered), overdue first then due date then title with Required before Optional, one highlighted
// "continue" row with the only primary button, "Hide completed" remembered per person, no search yet
// beyond the top bar's title filter.

type Tab = "todo" | "progress" | "done" | "all";
const TABS: { id: Tab; label: string }[] = [
  { id: "todo", label: "To do" },
  { id: "progress", label: "In progress" },
  { id: "done", label: "Completed" },
  { id: "all", label: "All" },
];
const isTab = (v: string | null): v is Tab => TABS.some((t) => t.id === v);

const matches = (e: EnrollmentSummary, tab: Tab) =>
  tab === "all" || (tab === "todo" && e.status === "not_started") || (tab === "progress" && e.status === "in_progress") || (tab === "done" && e.status === "completed");

const isOverdue = (e: EnrollmentSummary, now: Date) => e.status !== "completed" && !!e.dueDate && daysUntil(e.dueDate, now) < 0;

// Required before Optional happens in the list; this is the order inside one group.
function rank(e: EnrollmentSummary, now: Date): [number, string, string] {
  const group = isOverdue(e, now) ? 0 : e.status === "completed" ? 3 : e.dueDate ? 1 : 2;
  return [group, group === 1 || group === 0 ? e.dueDate! : "", e.course.title];
}
function byUrgency(now: Date) {
  return (a: EnrollmentSummary, b: EnrollmentSummary) => {
    const [ga, da, ta] = rank(a, now);
    const [gb, db, tb] = rank(b, now);
    return ga - gb || da.localeCompare(db) || ta.localeCompare(tb);
  };
}

function useRemembered<T extends string>(key: string, initial: T, valid: (v: string | null) => v is T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    try {
      const stored = localStorage.getItem(key);
      if (valid(stored)) setValue(stored);
    } catch {}
    // `valid` is a pure module-level guard; re-reading only when the key (person) changes is intended.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [
    value,
    (v) => {
      setValue(v);
      try {
        localStorage.setItem(key, v);
      } catch {}
    },
  ];
}

function DueChip({ e, now }: { e: EnrollmentSummary; now: Date }) {
  let label: string;
  let tone: string;
  if (e.status === "completed") {
    label = e.completedAt ? `Done ${formatDay(e.completedAt.slice(0, 10))}` : "Done";
    tone = "bg-success-tint text-success";
  } else if (!e.dueDate) {
    label = "No deadline";
    tone = "bg-muted text-muted-foreground";
  } else {
    const days = daysUntil(e.dueDate, now);
    if (days < 0) {
      label = `Overdue ${-days} ${-days === 1 ? "day" : "days"}`;
      tone = "bg-destructive-tint text-destructive";
    } else {
      label = `Due ${formatDay(e.dueDate)}`;
      tone = days <= 14 ? "bg-warning-tint text-warning" : "bg-muted text-muted-foreground";
    }
  }
  return <span className={cn("rounded-full px-2.5 py-0.75 text-[11px] font-medium whitespace-nowrap", tone)}>{label}</span>;
}

const BUTTON = "relative z-10 flex h-9 w-27.5 shrink-0 items-center justify-center rounded-lg px-4 text-[13px] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

function Row({ e, now, primary }: { e: EnrollmentSummary; now: Date; primary: boolean }) {
  const { lessonCount, durationMinutes } = e.course;
  const locked = !!e.lockedReason;
  const expired = e.status === "completed" && !!e.certificateValidUntil && daysUntil(e.certificateValidUntil, now) < 0;
  const meta = [
    lessonCount > 0 && `${lessonCount} lessons${durationMinutes > 0 ? ` · ${durationMinutes} min` : ""}`,
    e.assignedBy ? `Assigned by ${e.assignedBy.name}` : e.required ? null : "Self-enrolled",
  ]
    .filter(Boolean)
    .join(" · ");
  const learn = `/courses/${e.id}/learn${e.nextLesson ? `?lesson=${e.nextLesson.id}` : ""}`;
  const action =
    e.status === "completed"
      ? expired
        ? { label: "Renew", href: `/courses/${e.id}` }
        : { label: "Certificate", href: `/courses/${e.id}/complete` }
      : e.status === "not_started"
        ? { label: "Start", href: learn }
        : { label: "Continue", href: learn };
  const eyebrow =
    e.status === "in_progress"
      ? `Continue where you stopped${e.nextLesson && lessonCount > 0 ? ` · Lesson ${e.nextLesson.lessonIndex} of ${lessonCount}` : ""}`
      : "Overdue · start now";

  return (
    <li
      className={cn(
        "relative flex items-center gap-5 rounded-xl bg-card p-4 transition-shadow hover:shadow-md",
        primary ? "border-2 border-primary" : "border border-border",
        locked && "opacity-70 hover:shadow-none",
      )}
    >
      <Link href={`/courses/${e.id}`} aria-label={e.course.title} className="absolute inset-0 rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" />
      <CourseCover id={e.course.id} thumb className="h-19 w-32 shrink-0 rounded-[10px] max-sm:hidden" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {primary && <p className="truncate text-[10px] font-semibold tracking-wide text-primary uppercase">{eyebrow}</p>}
        <p className="truncate text-base font-semibold text-foreground">{e.course.title}</p>
        <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
          {locked && <Lock className="size-3 shrink-0" aria-hidden />}
          {locked ? e.lockedReason : meta}
        </p>
      </div>
      <div className="flex h-10 w-35 shrink-0 flex-col items-end max-lg:hidden">
        <DueChip e={e} now={now} />
      </div>
      <div className="flex h-10 w-32.5 shrink-0 flex-col gap-1.5 max-md:hidden">
        <span className="text-xs font-semibold text-foreground">{e.progressPct}%</span>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={e.progressPct} aria-valuemin={0} aria-valuemax={100} aria-label={`${e.course.title} progress`}>
          <div className={cn("h-full rounded-full", e.status === "completed" ? "bg-success" : "bg-primary")} style={{ width: `${e.progressPct}%` }} />
        </div>
      </div>
      {locked ? (
        <span className={cn(BUTTON, "border border-border bg-background text-muted-foreground")} aria-disabled>
          Locked
        </span>
      ) : (
        <Link href={action.href} className={cn(BUTTON, primary ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border border-border bg-background text-foreground hover:bg-accent")}>
          {action.label}
        </Link>
      )}
    </li>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-10 text-center">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="max-w-95 text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

export function MyLearningSkeleton() {
  // Three rows in the same layout as the real ones (Figma 103:1034); the head and tabs above stay real.
  return (
    <div className="flex flex-col gap-3" aria-hidden>
      <div className="skeleton h-3 w-16 rounded" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-5 rounded-xl border border-border bg-card p-4">
          <div className="skeleton h-19 w-32 shrink-0 rounded-[10px] max-sm:hidden" />
          <div className="flex flex-1 flex-col gap-2.5">
            <div className="skeleton h-3.5 w-60 max-w-full rounded" />
            <div className="skeleton h-2.5 w-40 max-w-full rounded" />
          </div>
          <div className="skeleton h-5 w-24 rounded-full max-lg:hidden" />
          <div className="skeleton h-8 w-32.5 rounded max-md:hidden" />
          <div className="skeleton h-9 w-27.5 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

// The part of the page that never waits for data: top bar, title, tabs. Counts stay blank until they are known,
// so the tabs keep their width when the numbers arrive. The loading route and the page render the same markup.
function Chrome({ tab, counts, onTab, hideDone, onHideDone, onSearch }: { tab: Tab; counts: Record<Tab, number> | null; onTab?: (t: Tab) => void; hideDone: boolean; onHideDone?: (v: boolean) => void; onSearch?: (q: string) => void }) {
  const { user } = useAuth();
  const title = coursesLabel(user);
  return (
    <>
      <TopBar searchPlaceholder="Search courses" onSearch={onSearch} />
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] leading-tight font-bold tracking-tight text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">Everything assigned to you, with the next deadline first.</p>
      </div>
      <div className="-mt-2 flex items-center justify-between gap-4 border-b border-border">
        <div role="tablist" aria-label={title} className="flex min-w-0 gap-4 sm:gap-7">
          {TABS.map((t) => {
            const selected = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onTab?.(t.id)}
                className={cn("-mb-px flex shrink-0 items-center gap-1.5 border-b-2 pt-1 pb-2.5 text-sm outline-none focus-visible:rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50", selected ? "border-primary font-semibold text-primary" : "border-transparent font-medium text-muted-foreground hover:text-foreground")}
              >
                {t.label}
                <span className={cn("inline-flex h-5.5 min-w-7 items-center justify-center rounded-full px-2.5 text-[11px] font-medium", selected ? "bg-primary-tint text-primary" : "bg-muted text-muted-foreground")}>{counts ? counts[t.id] : ""}</span>
              </button>
            );
          })}
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 pb-2.5 text-[13px] font-medium text-muted-foreground max-sm:hidden">
          <input type="checkbox" checked={hideDone} onChange={(e) => onHideDone?.(e.target.checked)} className="size-3.5 accent-primary" />
          Hide completed
        </label>
      </div>
    </>
  );
}

// Used by the route's loading.tsx and by RequireAuth while the person is still being signed in.
export function MyLearningLoading() {
  return (
    <PageFrame>
      <Chrome tab="all" counts={null} hideDone={false} />
      <MyLearningSkeleton />
    </PageFrame>
  );
}

export function MyLearning() {
  const { authFetch, user } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrollmentSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [query, setQuery] = useState("");
  const uid = user?.id ?? "";
  const [tab, setTab] = useRemembered<Tab>(`schultask:learning-tab:${uid}`, "all", isTab);
  const [hideDone, setHideDone] = useRemembered<"1" | "0">(`schultask:learning-hide-done:${uid}`, "0", (v): v is "1" | "0" => v === "1" || v === "0");

  useEffect(() => {
    setNow(new Date());
    Promise.all([authFetch<EnrollmentSummary[]>("/enrollments/me"), authFetch<AssignmentTarget[]>("/assignments/me").catch(() => [])])
      .then(([raw, assignments]) => setEnrollments(normalizeEnrollments(raw, assignments)))
      .catch(() => setError("Couldn't load your courses. Try refreshing the page."));
  }, [authFetch]);

  const ready = enrollments !== null && now !== null;
  const counts = useMemo(() => {
    const all = enrollments ?? [];
    return { todo: all.filter((e) => matches(e, "todo")).length, progress: all.filter((e) => matches(e, "progress")).length, done: all.filter((e) => matches(e, "done")).length, all: all.length };
  }, [enrollments]);

  const rows = useMemo(() => {
    if (!enrollments || !now) return [];
    const q = query.trim().toLowerCase();
    return enrollments
      .filter((e) => matches(e, tab) && !(tab === "all" && hideDone === "1" && e.status === "completed") && (!q || e.course.title.toLowerCase().includes(q)))
      .sort(byUrgency(now));
  }, [enrollments, now, tab, hideDone, query]);

  const required = rows.filter((e) => e.required);
  const optional = rows.filter((e) => !e.required);
  const primaryId = now ? rows.find((e) => !e.lockedReason && e.status !== "completed" && (e.status === "in_progress" || isOverdue(e, now)))?.id : undefined;

  return (
    <PageFrame>
      <Chrome tab={tab} counts={ready ? counts : null} onTab={setTab} hideDone={hideDone === "1"} onHideDone={(v) => setHideDone(v ? "1" : "0")} onSearch={setQuery} />

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : (
        <Reveal ready={ready} skeleton={<MyLearningSkeleton />}>
          <div role="tabpanel" className="flex flex-col gap-3">
            {enrollments?.length === 0 ? (
              <Message title="Nothing assigned yet">When your admin assigns a course it shows up here, and we send you an email.</Message>
            ) : rows.length === 0 ? (
              <Message title={query.trim() ? "No courses match your search" : `Nothing in ${TABS.find((t) => t.id === tab)?.label}`}>
                {query.trim() ? (
                  "Try a different word."
                ) : tab === "todo" ? (
                  <>
                    You are all caught up. See{" "}
                    <button type="button" className="font-medium text-primary hover:underline" onClick={() => setTab("done")}>
                      Completed
                    </button>{" "}
                    for certificates.
                  </>
                ) : tab === "progress" ? (
                  "Courses you have started show up here."
                ) : tab === "done" ? (
                  "Finish a course and your certificate shows up here."
                ) : (
                  "Every course here is completed. Turn off Hide completed to see them."
                )}
              </Message>
            ) : (
              [
                { label: "Required", list: required },
                { label: "Optional", list: optional },
              ]
                .filter((g) => g.list.length > 0)
                .map((g) => (
                  <section key={g.label} aria-label={g.label} className="flex flex-col gap-3">
                    <h2 className="mt-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{g.label}</h2>
                    <ul className="flex flex-col gap-3">
                      {g.list.map((e) => (
                        <Row key={e.id} e={e} now={now!} primary={e.id === primaryId} />
                      ))}
                    </ul>
                  </section>
                ))
            )}
          </div>
        </Reveal>
      )}
    </PageFrame>
  );
}
