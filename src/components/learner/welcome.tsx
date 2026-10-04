"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Check, Flame, Lock, Play } from "lucide-react";
import type { AssignmentTarget, WeeklyActivityPoint } from "@/types/shared";
import type { EnrollmentSummary, MyGamification } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { getLevelProgress, LEVELS } from "@/lib/gamification-levels";
import { daysLeftLabel, daysUntil, formatDay, greeting, normalizeEnrollments, pickFeatured } from "@/lib/learner-data";
import { PageFrame, Reveal } from "@/components/page-frame";
import { TopBar } from "@/components/top-bar";
import { LearnerCourseCard } from "@/components/learner/course-card";
import { cn } from "@/lib/utils";

// Figma "Learner · Welcome" (50:1448): greeting, "continue learning" hero with the module path, three
// glance cards (weekly goal, due soon, level), and the assigned courses. All labels such as "12 days
// left", "Level 4" and "222 points to …" are worked out here from raw values the server sends.

const DEFAULT_GAMIFICATION: MyGamification = { points: 0, weeklyGoalDays: 5, streakDays: 0 };
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function weekDays(now: Date): string[] {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => isoDay(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)));
}

function Hero({ e }: { e: EnrollmentSummary }) {
  const started = e.status === "in_progress";
  const total = e.course.lessonCount;
  const next = e.nextLesson;
  const learnHref = `/courses/${e.id}/learn${next ? `?lesson=${next.id}` : ""}`;
  const currentModule = e.modules.findIndex((m) => m.completedLessonCount < m.lessonCount);
  return (
    <section className="relative flex items-center gap-8 overflow-hidden rounded-[20px] bg-[linear-gradient(164deg,var(--brand-from)_0%,var(--brand-to)_70.922%)] px-6 py-8 text-white sm:px-10 sm:py-9">
      <div className="absolute -top-37.5 -right-15 size-105 rounded-full bg-white/7" aria-hidden />
      <div className="absolute top-42.5 right-60 size-65 rounded-full bg-white/7" aria-hidden />
      <div className="relative flex min-w-0 flex-1 flex-col items-start gap-3.5 lg:max-w-150">
        <p className="flex items-center gap-2 text-xs font-medium tracking-[0.1em] uppercase">
          <Flame className="size-3.5" strokeWidth={1.75} aria-hidden />
          {started ? "Continue learning" : "Ready when you are"}
        </p>
        <h2 className="text-[34px] leading-tight font-semibold tracking-tight">{e.course.title}</h2>
        {next ? (
          <p className="text-[15px]">
            Next up · Lesson {next.lessonIndex} · {next.title}
            {next.durationMinutes > 0 && ` · ${next.durationMinutes} min`}
          </p>
        ) : (
          <p className="text-[15px]">Pick up where you left off.</p>
        )}
        <div className="flex items-center gap-1.5">
          {total > 0 &&
            Array.from({ length: total }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 w-16 rounded-[3px]",
                  i < e.completedLessonCount ? "bg-white" : i === e.completedLessonCount ? "bg-white/55" : "bg-white/25",
                )}
              />
            ))}
          <span className={cn("text-[13px] font-medium", total > 0 && "ml-1.5")}>{e.progressPct}% complete</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={learnHref}
            className="flex items-center gap-2 rounded-[10px] bg-white px-5.5 py-3 text-[15px] font-semibold text-primary outline-none focus-visible:ring-[3px] focus-visible:ring-white/60"
          >
            <Play className="size-3.5 fill-current" aria-hidden />
            {started ? "Resume course" : "Start course"}
          </Link>
          <Link
            href={`/courses/${e.id}`}
            className="rounded-[10px] border-[1.5px] border-white px-5 py-3 text-[15px] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-white/60"
          >
            View course
          </Link>
        </div>
      </div>
      {e.modules.length > 0 && (
        <div className="relative hidden w-75 shrink-0 flex-col gap-3 rounded-2xl bg-card p-5 text-foreground lg:flex">
          <p className="text-[11px] font-medium tracking-[0.1em] text-muted-foreground">YOUR PATH</p>
          {e.modules.map((m, i) => {
            const done = m.lessonCount > 0 && m.completedLessonCount >= m.lessonCount;
            const current = !done && i === currentModule;
            return (
              <div key={m.id} className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full",
                    done ? "bg-success text-primary-foreground" : current ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground",
                  )}
                >
                  {done ? <Check className="size-3.5" strokeWidth={2.5} /> : current ? <Play className="size-2.5 fill-current" /> : <Lock className="size-3" />}
                </span>
                <span className={cn("flex flex-col", !done && !current && "text-muted-foreground")}>
                  <span className="text-[11px] text-muted-foreground">Module {i + 1}</span>
                  <span className="text-sm font-semibold">{m.title}</span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function GlanceCard({ title, chip, action, children }: { title: string; chip?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-49 flex-col gap-4 rounded-2xl border border-border bg-card p-5.5">
      <div className="flex items-center justify-between">
        <p className="text-[15px] font-semibold text-foreground">{title}</p>
        {chip && <span className="rounded-full bg-primary-tint px-2.5 py-1 text-xs font-medium text-primary">{chip}</span>}
        {action}
      </div>
      {children}
    </div>
  );
}

function WeeklyGoal({ now, activity, goal }: { now: Date; activity: WeeklyActivityPoint[]; goal: number }) {
  const days = weekDays(now);
  const today = isoDay(now);
  const activeOn = (d: string) => activity.some((p) => p.date === d && p.count > 0);
  const active = days.filter(activeOn).length;
  const remaining = Math.max(goal - active, 0);
  return (
    <GlanceCard title="Weekly goal" chip={`${active} of ${goal} days`}>
      <div className="flex items-start justify-between">
        {days.map((d, i) => {
          const done = activeOn(d);
          const isToday = d === today;
          return (
            <div key={d} className="flex flex-col items-center gap-1.5">
              {done ? (
                <span className="flex size-8.5 items-center justify-center rounded-full bg-success text-primary-foreground">
                  <Check className="size-4" strokeWidth={2.5} aria-label="Learned" />
                </span>
              ) : isToday ? (
                <span className="flex size-8.5 items-center justify-center rounded-full border-2 border-primary bg-primary-tint">
                  <span className="size-2 rounded-full bg-primary" aria-label="Today" />
                </span>
              ) : (
                <span className="size-8.5 rounded-full bg-secondary" />
              )}
              <span className={cn("text-xs", isToday ? "font-semibold text-primary" : "text-muted-foreground")}>{WEEKDAYS[i]}</span>
            </div>
          );
        })}
      </div>
      <p className="text-[13px] text-muted-foreground">
        {remaining > 0
          ? `Learn ${remaining} more ${remaining === 1 ? "day" : "days"} by Sunday to hit your goal.`
          : "You hit your goal this week."}
      </p>
    </GlanceCard>
  );
}

export function WelcomeSkeleton() {
  return (
    <div className="flex flex-col gap-7" aria-hidden>
      <div className="skeleton h-72 rounded-[20px]" />
      <div className="grid gap-6 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex h-49 flex-col gap-3 rounded-2xl border border-border bg-card p-5.5">
            <div className="skeleton h-4 w-28 rounded" />
            <div className="skeleton h-8 w-24 rounded" />
            <div className="skeleton mt-auto h-2 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

// Used by the route's loading.tsx and by RequireAuth while the person is still being signed in.
export function WelcomeLoading() {
  return (
    <PageFrame>
      <TopBar />
      <div className="flex flex-col gap-1.5">
        <div className="skeleton h-12 w-80 max-w-full rounded" />
        <div className="h-6" />
      </div>
      <WelcomeSkeleton />
    </PageFrame>
  );
}

export function LearnerWelcome() {
  const { authFetch, user } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrollmentSummary[] | null>(null);
  const [activity, setActivity] = useState<WeeklyActivityPoint[]>([]);
  const [gamification, setGamification] = useState<MyGamification>(DEFAULT_GAMIFICATION);
  const [error, setError] = useState<string | null>(null);
  // Date-relative text depends on the visitor's clock, so it is filled in after mount.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    Promise.all([
      authFetch<EnrollmentSummary[]>("/enrollments/me"),
      authFetch<AssignmentTarget[]>("/assignments/me").catch(() => []),
    ])
      .then(([raw, assignments]) => setEnrollments(normalizeEnrollments(raw, assignments)))
      .catch(() => setError("Couldn't load your dashboard. Try refreshing the page."));
    authFetch<WeeklyActivityPoint[]>("/analytics/me/weekly-activity").then(setActivity).catch(() => {});
    authFetch<MyGamification>("/me/gamification").then(setGamification).catch(() => {}); // not in the real API yet
  }, [authFetch]);

  const firstName = user?.name.split(" ")[0] ?? "";
  const featured = enrollments ? pickFeatured(enrollments) : null;
  const level = getLevelProgress(gamification.points);
  const nextTitle = LEVELS.find((t) => t.minPoints === level.nextLevelMinPoints)?.title;
  const dueSoon = (enrollments ?? [])
    .filter((e) => e.dueDate && e.status !== "completed")
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
    .slice(0, 2);
  const order = { in_progress: 0, not_started: 1, completed: 2 } as const;
  const assigned = [...(enrollments ?? [])].sort((a, b) => order[a.status] - order[b.status]).slice(0, 3);
  const left = featured ? featured.course.lessonCount - featured.completedLessonCount : 0;

  return (
    <PageFrame>
      <TopBar />
      <div className="flex flex-col gap-1.5">
        <h1 className="min-h-12 text-[38px] leading-tight font-semibold tracking-tight text-foreground">
          {now ? `${greeting(now)}, ${firstName}` : ""}
        </h1>
        <p className="text-base text-muted-foreground">
          {featured
            ? featured.course.lessonCount > 0 && left > 0
              ? `You are ${left} ${left === 1 ? "lesson" : "lessons"} away from finishing ${featured.course.title}.`
              : `Pick up where you left off in ${featured.course.title}.`
            : enrollments
              ? "You are all caught up."
              : ""}
        </p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {!error && (
        <Reveal ready={enrollments !== null} skeleton={<WelcomeSkeleton />} className="flex flex-col gap-7">
      {enrollments !== null && enrollments.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-10 text-center">
          <p className="text-sm font-medium text-foreground">Nothing assigned yet</p>
          <p className="text-sm text-muted-foreground">When your manager assigns you a course, it will show up here.</p>
        </div>
      )}

      {enrollments !== null && enrollments.length > 0 && (
        <>
          {featured && <Hero e={featured} />}
          <div className="grid gap-6 lg:grid-cols-3">
            {now && <WeeklyGoal now={now} activity={activity} goal={gamification.weeklyGoalDays} />}
            <GlanceCard
              title="Due soon"
              action={
                <Link href="/courses" className="text-[13px] font-medium text-primary hover:underline">
                  View all
                </Link>
              }
            >
              {dueSoon.length === 0 && <p className="text-[13px] text-muted-foreground">Nothing is due soon.</p>}
              {now &&
                dueSoon.map((e) => {
                  const urgent = daysUntil(e.dueDate!, now) <= 14;
                  return (
                    <Link key={e.id} href={`/courses/${e.id}`} className="flex items-center gap-3">
                      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-[10px]", urgent ? "bg-warning-tint text-warning" : "bg-primary-tint text-primary")}>
                        <Calendar className="size-4.5" strokeWidth={1.75} aria-hidden />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-medium text-foreground">{e.course.title}</span>
                        <span className="text-xs text-muted-foreground">
                          Due {formatDay(e.dueDate!)} · {daysLeftLabel(e.dueDate!, now)}
                        </span>
                      </span>
                    </Link>
                  );
                })}
            </GlanceCard>
            <GlanceCard title="Your level" chip={`Level ${level.level}`}>
              <p className="flex items-end gap-2">
                <span className="text-[32px] leading-none font-semibold tracking-tight text-foreground">
                  {gamification.points.toLocaleString("en-US")}
                </span>
                <span className="text-sm text-muted-foreground">points</span>
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-primary" style={{ width: `${level.progressPct}%` }} />
              </div>
              <p className="text-[13px] text-muted-foreground">
                {nextTitle ? `${level.pointsToNextLevel} points to ${nextTitle}` : "You reached the top level."}
              </p>
            </GlanceCard>
          </div>
          <div className="flex items-center justify-between">
            <h2 className="text-[22px] font-semibold tracking-tight text-foreground">Assigned to you</h2>
            <Link href="/courses" className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
              View all courses
              <ArrowRight className="size-3.5" strokeWidth={1.75} aria-hidden />
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {assigned.map((e) => (
              <LearnerCourseCard key={e.id} enrollment={e} />
            ))}
          </div>
        </>
      )}
        </Reveal>
      )}
    </PageFrame>
  );
}
