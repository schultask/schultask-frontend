"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertCircle, BarChart3, BookOpen, Calendar, CheckCircle2, Clock, Download, Mail, Plus, TrendingUp, Users } from "lucide-react";
import type { AnalyticsOverview, Team } from "@/types/proposed";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useFeedbackAction } from "@/lib/use-feedback-action";
import { TopBar } from "@/components/top-bar";
import { StateButton } from "@/components/ui/state-button";
import { ActivityChart, Card, CardHead, Chip, Kpi, TONES, activityStats, signed } from "./parts";
import { ExportDialog } from "./export-dialog";
import { PageFrame, Reveal } from "@/components/page-frame";
import { cn } from "@/lib/utils";
import { SelectField, type SelectOption } from "@/components/ui/select-field";

// Figma "Admin · Analytics" (57:1628) with its loading (74:2802), empty (74:3427) and error (74:4010) states.
// The filters, the extra fields and the export are proposed; against today's server the page falls back to
// the plain org-overview numbers and hides what the payload cannot fill.

type Overview = Omit<AnalyticsOverview, "period" | "previous" | "avgProgressPct" | "funnel" | "teams" | "hasData" | "courseCompletion"> &
  Partial<Pick<AnalyticsOverview, "period" | "previous" | "avgProgressPct" | "funnel" | "teams" | "hasData">> & {
    courseCompletion: (AnalyticsOverview["courseCompletion"][number] | (Omit<AnalyticsOverview["courseCompletion"][number], "status"> & { status?: undefined }))[];
  };

const PERIODS = [
  { days: 7, label: "Last 7 days" },
  { days: 30, label: "Last 30 days" },
  { days: 90, label: "Last 90 days" },
  { days: 365, label: "Last 12 months" },
] as const;

const STATUS = { published: { label: "Published", tone: "success" }, draft: { label: "Draft", tone: "neutral" }, archived: { label: "Archived", tone: "neutral" } } as const;

function Filter({ label, value, onChange, options, icon }: { label: string; value: string; onChange: (v: string) => void; options: readonly SelectOption[]; icon?: React.ReactNode }) {
  return (
    <div className="flex h-9.5 items-center gap-2 rounded-[10px] border border-border bg-card px-3 text-[13px]">
      {icon}
      <span className="text-muted-foreground">{label}</span>
      <SelectField look="inline" aria-label={label} value={value} onChange={onChange} options={options} />
    </div>
  );
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy aria-label="Loading analytics">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5.5">
            <div className="flex">
              <div className="size-9 skeleton rounded-[10px]" />
              <span className="flex-1" />
              <div className="h-6 w-12 skeleton rounded-full" />
            </div>
            <div className="h-4 w-32 skeleton rounded" />
            <div className="h-9 w-20 skeleton rounded" />
            <div className="h-8.5 skeleton rounded" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {[0, 1].map((i) => (
          <div key={i} className="flex h-107.5 flex-col gap-3 rounded-2xl border border-border bg-card p-6">
            <div className="skeleton h-4 w-40 rounded" />
            <div className="skeleton h-3 w-56 max-w-full rounded" />
            <div className="skeleton mt-2 flex-1 rounded-xl" />
          </div>
        ))}
      </div>
      <div className="flex h-96 flex-col gap-3 rounded-2xl border border-border bg-card p-6">
        <div className="skeleton h-4 w-40 rounded" />
        <div className="skeleton h-3 w-56 max-w-full rounded" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-5 rounded" />
        ))}
      </div>
    </div>
  );
}

function Empty() {
  return (
    <div className="flex flex-col items-center gap-5 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-primary-tint text-primary">
        <BarChart3 className="size-6" strokeWidth={1.75} aria-hidden />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">No learning data yet</h2>
        <p className="text-sm text-muted-foreground">Analytics fills in as soon as people start learning. Three steps get you there:</p>
      </div>
      <ol className="grid w-full max-w-190 gap-4 text-left sm:grid-cols-3">
        {[
          { icon: Users, step: "Step 1", title: "Invite people", text: "Add your team by email or CSV." },
          { icon: BookOpen, step: "Step 2", title: "Assign a course", text: "Pick one from the catalog or build your own." },
          { icon: Clock, step: "Step 3", title: "Check back tomorrow", text: "Numbers update every night." },
        ].map(({ icon: Icon, step, title, text }) => (
          <li key={step} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
            <span className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-[10px] bg-secondary text-muted-foreground">
                <Icon className="size-4" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="text-[11px] text-muted-foreground">{step}</span>
            </span>
            <span className="text-[15px] font-semibold text-foreground">{title}</span>
            <span className="text-[13px] text-muted-foreground">{text}</span>
          </li>
        ))}
      </ol>
      <div className="flex gap-3">
        <Link href="/admin/people" className="flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="size-4" aria-hidden /> Invite people
        </Link>
        <Link href="/catalog" className="flex h-9 items-center rounded-lg border border-border bg-card px-4 text-[13px] font-medium text-foreground hover:bg-accent">
          Browse catalog
        </Link>
      </div>
    </div>
  );
}

function ErrorCard({ onRetry, code }: { onRetry: () => void; code: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-14 text-center" role="alert">
      <span className="flex size-11 items-center justify-center rounded-xl bg-destructive-tint text-destructive">
        <AlertCircle className="size-5.5" strokeWidth={1.75} aria-hidden />
      </span>
      <h2 className="text-2xl font-semibold tracking-tight text-foreground">Analytics did not load</h2>
      <p className="max-w-100 text-sm leading-relaxed text-muted-foreground">The server did not answer in time. Your data is safe and nothing was lost. Try again in a moment.</p>
      <div className="flex gap-3">
        <button type="button" onClick={onRetry} className="h-9 rounded-lg bg-primary px-5 text-[13px] font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50">
          Try again
        </button>
        <a href="mailto:support@schultask.de" className="flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-4 text-[13px] font-medium text-foreground hover:bg-accent">
          <Mail className="size-4" aria-hidden /> Contact support
        </a>
      </div>
      <p className="text-xs text-muted-foreground">
        Error {code} · {new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} · Please quote this when you contact us
      </p>
    </div>
  );
}

// Same view the page shows while its data loads (title, the controls as soft blocks, then the skeleton);
// also the route's loading.tsx and the sign-in gap.
export function AnalyticsLoading() {
  return (
    <PageFrame>
      <TopBar />
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-foreground sm:text-[38px]">Analytics</h1>
          <p className="text-[15px] text-muted-foreground">How learning is landing across your company</p>
        </div>
        <span className="flex-1" />
        <div className="skeleton h-10 w-30 rounded-lg" />
        <div className="skeleton h-10 w-42 rounded-lg" />
      </div>
      <div className="flex h-9.5 flex-wrap items-center gap-2.5">
        <div className="skeleton h-9.5 w-44 rounded-lg" />
        <div className="skeleton h-9.5 w-44 rounded-lg" />
      </div>
      <Skeleton />
    </PageFrame>
  );
}

export function AdminAnalytics() {
  const { authFetch } = useAuth();
  const [days, setDays] = useState<7 | 30 | 90 | 365>(30);
  const [teamId, setTeamId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const q = new URLSearchParams({ days: String(days), ...(teamId && { teamId }), ...(courseId && { courseId }) });
    try {
      setData(await authFetch<Overview>(`/analytics/org-overview?${q}`));
    } catch (e) {
      setData(null);
      setError(e instanceof ApiError && e.details.code ? e.details.code.toUpperCase() : "ANALYTICS_UNAVAILABLE");
    }
  }, [authFetch, days, teamId, courseId]);

  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    authFetch<{ items?: Team[] } | Team[]>("/teams")
      .then((t) => setTeams(Array.isArray(t) ? t : (t.items ?? [])))
      .catch(() => {});
  }, [authFetch]);

  // "Refresh analytics" runs the nightly roll-up now (existing route), then reloads the numbers.
  const refresh = useFeedbackAction(
    useCallback(async () => {
      await authFetch("/analytics/rollup", { method: "POST" });
      await load();
    }, [authFetch, load]),
  );

  const stats = useMemo(() => (data ? activityStats(data.dau) : null), [data]);
  const [courseList, setCourseList] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    if (data && !courseId) setCourseList(data.courseCompletion.map((c) => ({ id: c.courseId, title: c.title })));
  }, [data, courseId]);

  const empty = data !== null && (data.hasData === false || (data.dau.length === 0 && data.courseCompletion.length === 0));
  const prev = data?.previous;
  const rate = data ? Math.round(data.completionRate) : 0;
  const bars = [...(data?.courseCompletion ?? [])].sort((a, b) => b.enrolledCount - a.enrolledCount).slice(0, 6).map((c) => ({ name: c.title, Enrolled: c.enrolledCount, Completed: c.completedCount }));
  const funnel = data?.funnel;
  const steps = funnel
    ? [
        { label: "Assigned", n: funnel.assigned, tone: "bg-primary" },
        { label: "Started", n: funnel.started, tone: "bg-primary" },
        { label: "Halfway", n: funnel.halfway, tone: "bg-primary" },
        { label: "Completed", n: funnel.completed, tone: "bg-success" },
      ]
    : [];
  const drop = steps.length
    ? steps.slice(1).reduce((worst, s, i) => (steps[i].n - s.n > worst.lost ? { from: steps[i].label, to: s.label, lost: steps[i].n - s.n } : worst), { from: "", to: "", lost: -1 })
    : null;
  const rows = [...(data?.courseCompletion ?? [])].sort((a, b) => b.enrolledCount - a.enrolledCount);
  const failed = refresh.state === "error";

  return (
    <PageFrame>
      <TopBar />
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-foreground sm:text-[38px]">Analytics</h1>
          <p className="text-[15px] text-muted-foreground">How learning is landing across your company</p>
        </div>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-[13px] font-medium text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Download className="size-4" aria-hidden /> Export CSV
        </button>
        <StateButton
          state={refresh.state}
          labels={{ idle: "Refresh analytics", loading: "Saving…", success: "Updated" }}
          onClick={() => void refresh.run()}
          className="min-w-42"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Filter label="Period" value={String(days)} onChange={(v) => setDays(Number(v) as typeof days)} icon={<Calendar className="size-3.75 text-muted-foreground" aria-hidden />} options={PERIODS.map((p) => ({ value: p.days, label: p.label }))} />
        {teams.length > 0 && (
          <Filter label="Team" value={teamId} onChange={setTeamId} options={[{ value: "", label: "All teams" }, ...teams.map((t) => ({ value: t.id, label: t.name }))]} />
        )}
        <Filter label="Course" value={courseId} onChange={setCourseId} options={[{ value: "", label: "All courses" }, ...courseList.map((c) => ({ value: c.id, label: c.title }))]} />
        <span className="flex-1" />
        <p className="text-xs text-muted-foreground">Compared with the previous {days === 365 ? "12 months" : `${days} days`}</p>
      </div>

      {failed && (
        <div className="flex items-center gap-3 rounded-lg bg-destructive-tint px-5 py-3 text-sm text-destructive" role="alert">
          <AlertCircle className="size-4" aria-hidden />
          We could not refresh analytics. Retry to load the latest numbers.
          <button type="button" className="ml-auto font-semibold underline-offset-2 hover:underline" onClick={() => void refresh.run()}>
            Retry
          </button>
        </div>
      )}

      {error && <ErrorCard code={error} onRetry={() => void load()} />}
      {!error && (
      <Reveal ready={!!data} skeleton={<Skeleton />} className="flex flex-col gap-7">
      {data && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              tone={TONES[0]}
              icon={Users}
              label="Active learners today"
              value={empty ? "—" : String(data.activeLearners)}
              chip={prev && !empty && <Chip tone={data.activeLearners >= prev.activeLearners ? "success" : "destructive"}>{signed(prev.activeLearners ? Math.round(((data.activeLearners - prev.activeLearners) / prev.activeLearners) * 100) : 0, "%")}</Chip>}
              spark={empty ? undefined : data.dau.slice(-14).map((d) => d.count)}
            />
            <Kpi
              tone={TONES[2]}
              icon={CheckCircle2}
              label="Completion rate"
              value={empty ? "—" : `${rate}%`}
              chip={prev && !empty && <Chip tone={rate >= prev.completionRate ? "success" : "destructive"}>{signed(rate - Math.round(prev.completionRate), " pts")}</Chip>}
            />
            <Kpi
              tone={TONES[1]}
              icon={BookOpen}
              label="Courses in progress"
              value={empty ? "—" : String(data.coursesInProgress)}
              chip={prev && !empty && data.coursesInProgress !== prev.coursesInProgress && <Chip tone="warning">{signed(data.coursesInProgress - prev.coursesInProgress, "")} new</Chip>}
            />
            <Kpi
              tone={TONES[0]}
              icon={TrendingUp}
              label="Average progress"
              value={empty || data.avgProgressPct == null ? "—" : `${Math.round(data.avgProgressPct)}%`}
              chip={prev && data.avgProgressPct != null && !empty && <Chip tone={data.avgProgressPct >= prev.avgProgressPct ? "success" : "destructive"}>{signed(Math.round(data.avgProgressPct - prev.avgProgressPct), " pts")}</Chip>}
            />
          </div>

          {empty ? (
            <Empty />
          ) : (
            <>
              <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
                <Card className="flex flex-col gap-4">
                  <CardHead title="Learning activity" subtitle={`Daily active learners · last ${days === 365 ? "12 months" : `${days} days`}`} />
                  <ActivityChart data={data.dau} />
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
                        {prev && prev.activeLearners > 0 && (
                          <div>
                            <dt className="text-xs text-muted-foreground">vs. previous period</dt>
                            <dd className="text-lg font-semibold tracking-tight text-success">{signed(Math.round(((data.activeLearners - prev.activeLearners) / prev.activeLearners) * 100), "%")}</dd>
                          </div>
                        )}
                      </dl>
                    </>
                  )}
                </Card>

                {funnel && (
                  <Card className="flex flex-col gap-4 p-5.5">
                    <CardHead title="Completion funnel" subtitle={`Assignments, last ${days === 365 ? "12 months" : `${days} days`}`} />
                    <ol className="flex flex-col gap-4">
                      {steps.map((s) => (
                        <li key={s.label} className="flex flex-col gap-2">
                          <p className="flex items-baseline gap-2 text-[13px]">
                            <span className="font-medium text-foreground">{s.label}</span>
                            <span className="flex-1" />
                            <span className="font-semibold">{s.n}</span>
                            <span className="w-9 text-right text-xs text-muted-foreground">{funnel.assigned ? Math.round((s.n / funnel.assigned) * 100) : 0}%</span>
                          </p>
                          <div className="h-2.5 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${s.n} of ${funnel.assigned}`}>
                            <div className={cn("h-full rounded-full", s.tone)} style={{ width: `${funnel.assigned ? (s.n / funnel.assigned) * 100 : 0}%` }} />
                          </div>
                        </li>
                      ))}
                    </ol>
                    {drop && drop.lost > 0 && (
                      <p className="flex items-start gap-2.5 rounded-[10px] bg-warning-tint p-3 text-[13px] leading-snug text-warning">
                        <TrendingUp className="mt-0.5 size-4 shrink-0" aria-hidden />
                        <span>
                          Biggest drop is between “{drop.from}” and “{drop.to}”. Shorter lessons may help.
                        </span>
                      </p>
                    )}
                  </Card>
                )}
              </div>

              <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
                <Card className="flex flex-col gap-4">
                  <CardHead
                    title="Enrollment vs. completion"
                    subtitle={`By course, last ${days === 365 ? "12 months" : `${days} days`}`}
                    right={
                      <ul className="flex gap-4 text-xs text-muted-foreground">
                        <li className="flex items-center gap-1.5">
                          <span className="size-2.5 rounded-sm bg-primary/25" aria-hidden /> Enrolled
                        </li>
                        <li className="flex items-center gap-1.5">
                          <span className="size-2.5 rounded-sm bg-primary" aria-hidden /> Completed
                        </li>
                      </ul>
                    }
                  />
                  <div className="h-57.5 w-full" role="img" aria-label="Enrolled and completed learners by course">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={bars} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} barGap={4}>
                        <CartesianGrid stroke="var(--border)" vertical={false} />
                        <XAxis dataKey="name" tickFormatter={(v: string) => (v.length > 16 ? `${v.slice(0, 15)}…` : v)} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} interval={0} />
                        <YAxis allowDecimals={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{ fill: "var(--secondary)" }} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "none" }} />
                        <Bar dataKey="Enrolled" fill="var(--primary)" fillOpacity={0.25} radius={[4, 4, 0, 0]} maxBarSize={28} />
                        <Bar dataKey="Completed" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                {data.teams && data.teams.length > 0 && (
                  <Card className="flex flex-col gap-4 p-5.5">
                    <CardHead title="Completion by team" subtitle="Share of assignments done" />
                    <ul className="flex flex-col gap-4">
                      {data.teams.map((t) => (
                        <li key={t.teamId} className="flex flex-col gap-2">
                          <div className="flex items-center">
                            <p className="flex flex-col">
                              <span className="text-sm font-semibold text-foreground">{t.name}</span>
                              <span className="text-xs text-muted-foreground">{t.learnerCount} learners</span>
                            </p>
                            <span className="flex-1" />
                            <span className="text-base font-semibold">{t.completionRate}%</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${t.completionRate}%`}>
                            <div className={cn("h-full rounded-full", t.completionRate >= 80 ? "bg-success" : t.completionRate >= 60 ? "bg-primary" : "bg-warning")} style={{ width: `${t.completionRate}%` }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
              </div>

              <Card className="flex flex-col gap-4">
                <CardHead title="All courses" subtitle="Sorted by enrolled learners" />
                <div className="overflow-x-auto">
                  <table className="w-full min-w-170 text-left">
                    <thead>
                      <tr className="border-b border-border text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                        <th className="pb-3 font-medium">Course</th>
                        <th className="w-24 pb-3 font-medium">Enrolled</th>
                        <th className="w-28 pb-3 font-medium">Completed</th>
                        <th className="w-52 pb-3 font-medium">Avg. progress</th>
                        <th className="w-28 pb-3 font-medium">Status</th>
                        <th className="w-28 pb-3 font-medium"><span className="sr-only">Answers</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(0, 6).map((c, i) => {
                        const status = c.status ? STATUS[c.status] : null;
                        return (
                          <tr key={c.courseId} className="border-b border-border">
                            <td className="py-3">
                              <span className="flex items-center gap-3">
                                <span className={cn("flex size-8.5 shrink-0 items-center justify-center rounded-[10px]", TONES[i % TONES.length].tile)}>
                                  <BookOpen className="size-4.25" strokeWidth={1.75} aria-hidden />
                                </span>
                                <span className="text-sm font-medium text-foreground">{c.title}</span>
                              </span>
                            </td>
                            <td className="py-3 text-sm tabular-nums">{c.enrolledCount}</td>
                            <td className="py-3 text-sm tabular-nums">{c.completedCount}</td>
                            <td className="py-3">
                              <span className="flex items-center gap-2.5">
                                <span className="h-1.5 w-32 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${Math.round(c.avgProgressPct)}%`}>
                                  <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.round(c.avgProgressPct)}%` }} />
                                </span>
                                <span className="text-[13px] font-semibold">{Math.round(c.avgProgressPct)}%</span>
                              </span>
                            </td>
                            <td className="py-3">{status && <Chip tone={status.tone}>{status.label}</Chip>}</td>
                            <td className="py-3 text-right">
                              <Link href={`/analytics/${c.courseId}/responses`} className="text-[13px] font-medium text-primary hover:underline">
                                Answers
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="flex items-center text-[13px] text-muted-foreground">
                  Showing {Math.min(6, rows.length)} of {rows.length} courses
                  <span className="flex-1" />
                  <Link href="/admin/courses" className="font-medium text-primary hover:underline">
                    View all courses
                  </Link>
                </p>
              </Card>
            </>
          )}
        </>
      )}
      </Reveal>
      )}

      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} teamId={teamId || undefined} courseId={courseId || undefined} />
    </PageFrame>
  );
}
