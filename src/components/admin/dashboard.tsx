"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BookOpen, Check, CheckCircle2, Plus, Send, Sparkles, Users } from "lucide-react";
import type { AnalyticsOrgOverview, NeedsAttentionRow } from "@/types/shared";
import type { AdminSummary, RecentActivityItem, SendRemindersRequest, SendRemindersResponse } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { PageFrame, Reveal } from "@/components/page-frame";
import { TopBar } from "@/components/top-bar";
import { ProgressRing } from "@/components/ui/progress-ring";
import { StateButton } from "@/components/ui/state-button";
import { ActivityChart, Card, CardHead, Chip, Kpi, signed, TONES, activityStats, initialsOf, timeAgo } from "./parts";
import { Onboarding } from "./onboarding";
import { cn } from "@/lib/utils";

// Figma "Admin · Dashboard" (54:2044): org health hero, four KPI tiles, learning activity, who needs a nudge,
// course performance and recent activity. The summary route is proposed; against a server without it the page
// still renders from org-overview and needs-attention, minus the parts that need the summary.

type Data = { summary: AdminSummary | null; overview: AnalyticsOrgOverview; attention: NeedsAttentionRow[] };

function useDashboardData() {
  const { authFetch } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const [summary, overview, attention] = await Promise.all([
        authFetch<AdminSummary>("/analytics/admin-summary").catch(() => null),
        authFetch<AnalyticsOrgOverview>("/analytics/org-overview"),
        authFetch<NeedsAttentionRow[]>("/analytics/needs-attention?limit=4").catch(() => []),
      ]);
      setData({ summary, overview, attention });
    } catch {
      setError("Couldn't load your dashboard. Try refreshing the page.");
    }
  }, [authFetch]);
  useEffect(() => {
    void load();
  }, [load]);
  return { data, error };
}

const ACTIVITY = {
  course_completed: { icon: Check, tone: TONES[2] },
  learners_assigned: { icon: Users, tone: TONES[0] },
  ai_draft_ready: { icon: Sparkles, tone: TONES[1] },
  learner_overdue: { icon: AlertTriangle, tone: TONES[3] },
} as const;

function activityText(a: RecentActivityItem) {
  switch (a.type) {
    case "course_completed":
      return `${a.actorName} completed ${a.courseTitle}`;
    case "learners_assigned":
      return `${a.count} learners assigned ${a.courseTitle}`;
    case "ai_draft_ready":
      return `AI draft “${a.courseTitle}” is ready`;
    case "learner_overdue":
      return `${a.actorName} is ${a.daysOverdue} days overdue`;
  }
}

const RANGES = [
  { id: 7, label: "7D" },
  { id: 30, label: "30D" },
  { id: 90, label: "90D" },
] as const;

function Loaded({ data, error }: { data: Data | null; error: string | null }) {
  const { authFetch, user } = useAuth();
  const [now, setNow] = useState<Date | null>(null);
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [skipped, setSkipped] = useState(false);
  const [remindedIds, setRemindedIds] = useState<Set<string>>(new Set());

  useEffect(() => setNow(new Date()), []);

  const remind = useFeedbackAction(
    useCallback(
      (req: SendRemindersRequest) => authFetch<SendRemindersResponse>("/reminders", { method: "POST", body: req }),
      [authFetch],
    ),
  );

  const dau = useMemo(() => (data ? data.overview.dau.slice(-range) : []), [data, range]);
  const stats = useMemo(() => activityStats(dau), [dau]);

  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!data) return null;

  const { summary, overview, attention } = data;
  const onboarding = summary?.onboarding ?? null;
  const onboardingOpen = !!onboarding && onboarding.steps.some((s) => !s.done);

  if (onboarding && onboardingOpen && !(onboarding.skipped || skipped)) {
    return (
      <Onboarding
        state={onboarding}
        now={now}
        onSkip={async () => {
          await authFetch("/company/onboarding", { method: "PATCH", body: { skipped: true } });
          setSkipped(true);
        }}
      />
    );
  }

  const overdue = summary?.overdueAssignments ?? attention.length;
  const rate = Math.round(summary?.completionRate ?? overview.completionRate);
  const q = summary?.quarter;
  const ringPct = q && q.assigned > 0 ? Math.round((q.completed / q.assigned) * 100) : rate;
  const spark = overview.dau.slice(-14).map((d) => d.count);
  const published = summary?.publishedCourses;
  const top = [...overview.courseCompletion].sort((a, b) => b.enrolledCount - a.enrolledCount).slice(0, 4);
  const activity = [...(summary?.recentActivity ?? [])].sort((a, b) => b.at.localeCompare(a.at));
  const drafts = summary?.aiDraftsWaiting ?? 0;
  const delta = summary?.delta;

  const meta = [summary && `${summary.company.name}`, summary && `${summary.company.learnerCount} learners`, published != null && `${published} published courses`, "updated just now"].filter(Boolean).join(" · ");

  return (
    <PageFrame>
      <TopBar />
      {onboarding && !onboardingOpen ? null : onboarding && (onboarding.skipped || skipped) ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-5 py-3 text-sm">
          <span className="font-semibold text-foreground">Finish setting up</span>
          <span className="text-muted-foreground">
            {onboarding.steps.filter((s) => s.done).length} of {onboarding.steps.length} steps done
          </span>
          <Link href="/catalog" className="ml-auto font-medium text-primary hover:underline">
            Continue setup
          </Link>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-foreground sm:text-[38px]">Team learning overview</h1>
        <p className="text-[15px] text-muted-foreground">{meta || `Welcome back${user ? `, ${user.name.split(" ")[0]}` : ""}`}</p>
      </div>

      <section className="relative flex flex-col gap-8 overflow-hidden rounded-3xl bg-[linear-gradient(160deg,var(--brand-from)_0%,var(--brand-to)_71.4%)] p-6 text-white sm:p-9 lg:flex-row lg:items-center">
        <div className="absolute -top-37.5 left-190 size-105 rounded-full bg-white/7" aria-hidden />
        <div className="absolute top-30 left-155 size-60 rounded-full bg-white/7" aria-hidden />
        <div className="relative flex max-w-150 flex-1 flex-col items-start gap-3.5">
          <p className="flex items-center gap-2 rounded-full bg-white/18 px-3 py-1.25 text-xs font-medium">
            <span className={cn("size-2 rounded-full", rate >= 70 ? "bg-[#7de0b5]" : "bg-[#ffd166]")} aria-hidden />
            {rate >= 70 ? "On track" : "Needs a push"}
            {q ? ` this quarter` : ""}
          </p>
          <h2 className="text-[26px] leading-tight font-bold tracking-tight sm:text-[32px]">{rate}% of assigned learning is on track</h2>
          <p className="text-[15px] leading-relaxed text-white/80">
            {overdue > 0
              ? `${overdue} ${overdue === 1 ? "learner is" : "learners are"} overdue. A friendly reminder usually brings most of them back within a day.`
              : "Nobody is overdue. Everything assigned is on schedule."}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={overdue === 0 || remind.state === "loading"}
              onClick={() => void remind.run({ scope: "all_overdue" })}
              className="flex items-center gap-2 rounded-lg bg-card px-4.5 py-2.75 text-sm font-semibold text-primary outline-none focus-visible:ring-[3px] focus-visible:ring-white/60 disabled:opacity-60"
            >
              {remind.state === "success" ? <Check className="size-4" aria-hidden /> : <Send className="size-4" aria-hidden />}
              {remind.state === "loading" ? "Sending…" : remind.state === "success" ? "Reminders sent" : remind.state === "error" ? "Failed · Retry" : "Send reminders"}
            </button>
            <Link href="/admin/assignments" className="flex items-center gap-2 rounded-lg bg-white/18 px-4.5 py-2.75 text-sm font-semibold outline-none hover:bg-white/25 focus-visible:ring-[3px] focus-visible:ring-white/60">
              <Plus className="size-4" aria-hidden />
              Assign a course
            </Link>
          </div>
        </div>
        {q && (
          <div className="relative flex w-full flex-col gap-4 rounded-2xl border border-border bg-card p-5.5 text-foreground lg:w-80">
            <div className="flex items-center gap-4">
              <ProgressRing value={ringPct} size={92} strokeWidth={9} trackClassName="stroke-primary-tint">
                <span className="text-xl font-bold">{ringPct}%</span>
              </ProgressRing>
              <div className="flex flex-col gap-0.5">
                <p className="text-xs font-medium text-muted-foreground">{q.label.split("-").pop()} completion</p>
                <p className="text-xl font-semibold tracking-tight">
                  {q.completed} of {q.assigned}
                </p>
                <p className="text-xs text-muted-foreground">assignments</p>
              </div>
            </div>
            <dl className="flex flex-col gap-2 text-[13px]">
              {[
                ["Completed", q.completed, "bg-success"],
                ["In progress", q.inProgress, "bg-primary"],
                ["Overdue", q.overdue, "bg-destructive"],
              ].map(([label, n, dot]) => (
                <div key={label as string} className="flex items-center gap-2">
                  <span className={cn("size-2 rounded-full", dot as string)} aria-hidden />
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="ml-auto font-semibold">{n}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </section>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          tone={TONES[0]}
          icon={Users}
          label="Active learners today"
          value={String(overview.activeLearners)}
          chip={delta && <Chip tone={delta.activeLearnersPct >= 0 ? "success" : "destructive"}>{signed(delta.activeLearnersPct, "%")}</Chip>}
          spark={spark}
        />
        <Kpi
          tone={TONES[2]}
          icon={CheckCircle2}
          label="Completion rate"
          value={`${rate}%`}
          chip={delta && <Chip tone={delta.completionRatePts >= 0 ? "success" : "destructive"}>{signed(delta.completionRatePts, " pts")}</Chip>}
        />
        <Kpi
          tone={TONES[3]}
          icon={AlertTriangle}
          label="Overdue assignments"
          value={String(overdue)}
          chip={delta && delta.newOverdue > 0 ? <Chip tone="destructive">{delta.newOverdue} new</Chip> : undefined}
        />
        <Kpi
          tone={TONES[1]}
          icon={BookOpen}
          label="Published courses"
          value={String(published ?? overview.courseCompletion.length)}
          chip={drafts > 0 ? <Chip tone="warning">{drafts} AI drafts</Chip> : undefined}
        />
      </div>

      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="flex flex-col gap-4">
          <CardHead
            title="Learning activity"
            subtitle={`Daily active learners · last ${range} days`}
            right={
              <div className="flex gap-0.5 rounded-[10px] bg-secondary p-0.75" role="group" aria-label="Range">
                {RANGES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    disabled={r.id > 30 && overview.dau.length <= 30}
                    aria-pressed={range === r.id}
                    onClick={() => setRange(r.id)}
                    className={cn(
                      "rounded-lg px-3 py-1.25 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                      range === r.id ? "bg-card font-semibold text-foreground" : "font-medium text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            }
          />
          <ActivityChart data={dau} />
          {stats && (
            <>
              <div className="h-px bg-border" />
              <dl className="flex flex-wrap gap-x-10 gap-y-3">
                <div>
                  <dt className="text-xs text-muted-foreground">Peak day</dt>
                  <dd className="text-lg font-semibold tracking-tight">{stats.peak}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Daily average</dt>
                  <dd className="text-lg font-semibold tracking-tight">{stats.avg}</dd>
                </div>
                {stats.dip !== null && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Weekend dip</dt>
                    <dd className={cn("text-lg font-semibold tracking-tight", stats.dip < 0 ? "text-destructive" : "text-success")}>{signed(stats.dip, "%")}</dd>
                  </div>
                )}
                {delta && range === 30 && (
                  <div>
                    <dt className="text-xs text-muted-foreground">vs. previous 30 days</dt>
                    <dd className={cn("text-lg font-semibold tracking-tight", delta.activeLearnersPct >= 0 ? "text-success" : "text-destructive")}>{signed(delta.activeLearnersPct, "%")}</dd>
                  </div>
                )}
              </dl>
            </>
          )}
        </Card>

        <Card className="flex flex-col gap-3.5 p-5.5">
          <CardHead title="Needs attention" right={overdue > 0 ? <Chip tone="destructive">{overdue} overdue</Chip> : <Chip tone="success">All caught up</Chip>} />
          {attention.length === 0 && <p className="py-4 text-sm text-muted-foreground">Nobody is overdue right now.</p>}
          <ul className="flex flex-col">
            {attention.map((row, i) => {
              const key = `${row.userId}:${row.courseId}`;
              const tone = TONES[i % TONES.length];
              const sent = remindedIds.has(key);
              return (
                <li key={key} className="flex items-center gap-3 border-t border-border py-3 first:border-0 first:pt-0">
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold", tone.tile)} aria-hidden>
                    {initialsOf(row.userName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{row.userName}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.courseTitle} · {row.daysOverdue} days late
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={sent}
                    onClick={async () => {
                      await authFetch<SendRemindersResponse>("/reminders", { method: "POST", body: { scope: "people", userIds: [row.userId], courseId: row.courseId } satisfies SendRemindersRequest })
                        .then(() => setRemindedIds((s) => new Set(s).add(key)))
                        .catch(() => {});
                    }}
                    aria-label={`Remind ${row.userName}`}
                    className="shrink-0 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:text-success"
                  >
                    {sent ? "Sent" : "Remind"}
                  </button>
                </li>
              );
            })}
          </ul>
          {overdue > 0 && (
            <StateButton
              state={remind.state}
              labels={{ idle: `Remind all ${overdue}`, loading: "Sending…", success: "Reminders sent" }}
              idleIcon={<Send className="size-4" aria-hidden />}
              onClick={() => void remind.run({ scope: "all_overdue" })}
              className="w-full justify-center"
            />
          )}
        </Card>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="flex flex-col gap-4">
          <CardHead
            title="Course performance"
            subtitle="Enrollment and completion by course"
            right={
              <Link href="/analytics" className="flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
                View analytics
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            }
          />
          {top.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No courses have enrollment data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-120 text-left">
                <thead>
                  <tr className="border-b border-border text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                    <th className="pb-3 font-medium">Course</th>
                    <th className="w-20 pb-3 font-medium">Enrolled</th>
                    <th className="w-24 pb-3 font-medium">Completed</th>
                    <th className="w-44 pb-3 font-medium">Avg. progress</th>
                  </tr>
                </thead>
                <tbody>
                  {top.map((c, i) => (
                    <tr key={c.courseId} className="border-b border-border last:border-0">
                      <td className="py-2.5">
                        <span className="flex items-center gap-3">
                          <span className={cn("flex size-8.5 shrink-0 items-center justify-center rounded-[10px]", TONES[i % TONES.length].tile)}>
                            <BookOpen className="size-4.25" strokeWidth={1.75} aria-hidden />
                          </span>
                          <span className="text-sm font-medium text-foreground">{c.title}</span>
                        </span>
                      </td>
                      <td className="py-2.5 text-sm tabular-nums">{c.enrolledCount}</td>
                      <td className="py-2.5 text-sm tabular-nums">{c.completedCount}</td>
                      <td className="py-2.5">
                        <span className="flex items-center gap-2.5">
                          <span className="h-1.5 w-30 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${Math.round(c.avgProgressPct)}%`}>
                            <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.round(c.avgProgressPct)}%` }} />
                          </span>
                          <span className="text-[13px] font-semibold">{Math.round(c.avgProgressPct)}%</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-5">
          {activity.length > 0 && now && (
            <Card className="flex flex-col gap-3.5 p-5.5">
              <CardHead title="Recent activity" />
              <ul className="flex flex-col gap-3.5">
                {activity.map((a) => {
                  const { icon: Icon, tone } = ACTIVITY[a.type];
                  return (
                    <li key={a.id} className="flex items-start gap-3">
                      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[10px]", tone.tile)}>
                        <Icon className="size-4" strokeWidth={1.75} aria-hidden />
                      </span>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <p className="text-[13px] font-medium text-foreground">{activityText(a)}</p>
                        <p className="text-xs text-muted-foreground">{timeAgo(a.at, now)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
          {drafts > 0 && (
            <section className="flex flex-col gap-2.5 rounded-2xl bg-primary-tint p-5">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-primary">
                <Sparkles className="size-4.5" strokeWidth={1.75} aria-hidden />
                Course Studio
              </p>
              <p className="text-[15px] leading-snug font-semibold text-foreground">
                {drafts} AI {drafts === 1 ? "draft is" : "drafts are"} waiting for your review.
              </p>
              <Link href="/admin/studio" className="flex w-fit items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline">
                Review drafts
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </section>
          )}
        </div>
      </div>
    </PageFrame>
  );
}

function AdminDashboardSkeleton() {
  return (
    <PageFrame>
      <TopBar />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-foreground sm:text-[38px]">Team learning overview</h1>
        <div className="skeleton h-5 w-96 max-w-full rounded" />
      </div>
      <div className="skeleton h-64 rounded-3xl" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex h-40 flex-col gap-3 rounded-2xl border border-border bg-card p-5.5">
            <div className="skeleton size-9 rounded-[10px]" />
            <div className="skeleton h-4 w-32 rounded" />
            <div className="skeleton h-9 w-20 rounded" />
          </div>
        ))}
      </div>
    </PageFrame>
  );
}

// Used by the route's loading.tsx and by RequireAuth while the person is still being signed in.
export { AdminDashboardSkeleton as AdminDashboardLoading };

export function AdminDashboard() {
  const { data, error } = useDashboardData();
  return (
    <Reveal ready={data !== null || error !== null} skeleton={<AdminDashboardSkeleton />}>
      <Loaded data={data} error={error} />
    </Reveal>
  );
}
