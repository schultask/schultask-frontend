import { ArrowRight, Calendar, Check, Flame, Lock, Play } from "lucide-react";
import { CourseCover } from "@/components/course-cover";
import { TopBar } from "@/components/top-bar";
import { cn } from "@/lib/utils";
import { AppSidebar } from "./app-sidebar";
import { d } from "./mock-ui";
import { Screen } from "./screen";

// Figma "Learner · Welcome" (50:1448), with fixed data. Markup and classes follow components/learner/welcome.tsx.
const NOW = new Date("2026-10-04T18:00:00");
const PATH = [
  { module: 1, title: "Basics", state: "done" },
  { module: 2, title: "Lawful reasons", state: "current" },
  { module: 3, title: "In practice", state: "locked" },
] as const;
const WEEK = ["M", "T", "W", "T", "F", "S", "S"];
const DONE = [false, false, true, false, true, true, false];

function Glance({ title, chip, action, children }: { title: string; chip?: string; action?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-49 flex-col gap-4 rounded-2xl border border-border bg-card p-5.5">
      <div className="flex items-center justify-between">
        <p className="text-[15px] font-semibold text-foreground">{title}</p>
        {chip && <span className="rounded-full bg-primary-tint px-2.5 py-1 text-xs font-medium text-primary">{chip}</span>}
        {action && <span className="text-[13px] font-medium text-primary">{action}</span>}
      </div>
      {children}
    </div>
  );
}

function CourseCard({ id, status, title, meta, due, pct }: { id: string; status: "progress" | "new"; title: string; meta: string; due: string; pct: number }) {
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <CourseCover id={id} className="h-28 w-full shrink-0" />
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", status === "progress" ? "bg-primary-tint text-primary" : "bg-secondary text-muted-foreground")}>
            {status === "progress" ? "In progress" : "Not started"}
          </span>
          <span className="text-xs text-muted-foreground">{meta}</span>
        </div>
        <p className="text-lg font-semibold tracking-tight text-foreground">{title}</p>
        <div className="flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
            <div className="mk-grow h-full origin-left rounded-full bg-primary" style={{ width: `${Math.max(pct, 1)}%` }} />
          </div>
          <span className="text-xs font-medium text-muted-foreground">{pct}%</span>
        </div>
        <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <Calendar className="size-3.5" strokeWidth={1.75} aria-hidden />
          {due}
          <span className="flex-1" />
          <ArrowRight className="size-4 text-primary" strokeWidth={1.75} aria-hidden />
        </div>
      </div>
    </div>
  );
}

export function WelcomeScreen({ label, className }: { label: string; className?: string }) {
  return (
    <Screen label={label} width={1440} height={780} className={className}>
      <div className="flex h-full bg-background">
        <AppSidebar role="learner" active="dashboard" name="Anna Schneider" initials="AS" />
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="mx-auto flex w-full max-w-296 flex-col gap-7 p-8">
            <TopBar now={NOW} className="mk-rise" />
            <div className="mk-rise flex flex-col gap-1.5" style={d(1)}>
              <h1 className="text-[38px] leading-tight font-semibold tracking-tight text-foreground">Good evening, Anna</h1>
              <p className="text-base text-muted-foreground">You are 3 lessons away from finishing Data protection basics (DSGVO).</p>
            </div>
            <section className="mk-rise relative flex items-center gap-8 overflow-hidden rounded-[20px] bg-[linear-gradient(164deg,var(--brand-from)_0%,var(--brand-to)_70.922%)] px-10 py-9 text-white" style={d(2)}>
              <div className="absolute -top-37.5 -right-15 size-105 rounded-full bg-white/7" aria-hidden />
              <div className="absolute top-42.5 right-60 size-65 rounded-full bg-white/7" aria-hidden />
              <div className="relative flex min-w-0 flex-1 flex-col items-start gap-3.5 max-w-150">
                <p className="flex items-center gap-2 text-xs font-medium tracking-[0.1em] uppercase">
                  <Flame className="size-3.5" strokeWidth={1.75} aria-hidden />
                  Continue learning
                </p>
                <h2 className="text-[34px] leading-tight font-semibold tracking-tight">Data protection basics (DSGVO)</h2>
                <p className="text-[15px]">Next up · Lesson 3 · Lawful reasons for processing · 8 min</p>
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span key={i} className={cn("h-1.5 w-16 rounded-[3px]", i < 2 ? "mk-grow origin-left bg-white" : i === 2 ? "bg-white/55" : "bg-white/25")} style={d(i)} />
                  ))}
                  <span className="ml-1.5 text-[13px] font-medium">40% complete</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="mk-pulse flex items-center gap-2 rounded-[10px] bg-white px-5.5 py-3 text-[15px] font-semibold text-primary">
                    <Play className="size-3.5 fill-current" aria-hidden />
                    Resume course
                  </span>
                  <span className="rounded-[10px] border-[1.5px] border-white px-5 py-3 text-[15px] font-medium">View course</span>
                </div>
              </div>
              <div className="relative flex w-75 shrink-0 flex-col gap-3 rounded-2xl bg-card p-5 text-foreground">
                <p className="text-[11px] font-medium tracking-[0.1em] text-muted-foreground">YOUR PATH</p>
                {PATH.map((p, i) => (
                  <div key={p.title} className="flex items-center gap-3">
                    <span
                      className={cn(
                        "mk-pop flex size-7 shrink-0 items-center justify-center rounded-full",
                        p.state === "done" ? "bg-success text-primary-foreground" : p.state === "current" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground",
                      )}
                      style={d(i)}
                    >
                      {p.state === "done" ? <Check className="size-3.5" strokeWidth={2.5} /> : p.state === "current" ? <Play className="size-2.5 fill-current" /> : <Lock className="size-3" />}
                    </span>
                    <span className={cn("flex flex-col", p.state === "locked" && "text-muted-foreground")}>
                      <span className="text-[11px] text-muted-foreground">Module {p.module}</span>
                      <span className="text-sm font-semibold">{p.title}</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>
            <div className="mk-rise grid grid-cols-3 gap-6" style={d(3)}>
              <Glance title="Weekly goal" chip="3 of 5 days">
                <div className="flex items-start justify-between">
                  {WEEK.map((w, i) => (
                    <div key={i} className="flex flex-col items-center gap-1.5">
                      {DONE[i] ? (
                        <span className="mk-pop flex size-8.5 items-center justify-center rounded-full bg-success text-primary-foreground" style={d(i)}>
                          <Check className="size-4" strokeWidth={2.5} />
                        </span>
                      ) : i === 6 ? (
                        <span className="flex size-8.5 items-center justify-center rounded-full border-2 border-primary bg-primary-tint">
                          <span className="size-2 rounded-full bg-primary" />
                        </span>
                      ) : (
                        <span className="size-8.5 rounded-full bg-secondary" />
                      )}
                      <span className={cn("text-xs", i === 6 ? "font-semibold text-primary" : "text-muted-foreground")}>{w}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[13px] text-muted-foreground">Learn 2 more days by Sunday to hit your goal.</p>
              </Glance>
              <Glance title="Due soon" action="View all">
                {[
                  ["Fire safety basics", "Due 1 Oct · 3 days overdue"],
                  ["Data protection basics (DSGVO)", "Due 15 Oct · 11 days left"],
                ].map(([t, s]) => (
                  <div key={t} className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-warning-tint text-warning">
                      <Calendar className="size-4.5" strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium text-foreground">{t}</span>
                      <span className="text-xs text-muted-foreground">{s}</span>
                    </span>
                  </div>
                ))}
              </Glance>
              <Glance title="Your level" chip="Level 4">
                <p className="flex items-end gap-2">
                  <span className="text-[32px] leading-none font-semibold tracking-tight text-foreground">1,278</span>
                  <span className="text-sm text-muted-foreground">points</span>
                </p>
                <div className="h-2 overflow-hidden rounded-full bg-secondary">
                  <div className="mk-grow h-full origin-left rounded-full bg-primary" style={{ width: "56%" }} />
                </div>
                <p className="text-[13px] text-muted-foreground">222 points to Team champion</p>
              </Glance>
            </div>
            <div className="mk-rise flex items-center justify-between" style={d(4)}>
              <h2 className="text-[22px] font-semibold tracking-tight text-foreground">Assigned to you</h2>
              <span className="flex items-center gap-1.5 text-sm font-medium text-primary">
                View all courses
                <ArrowRight className="size-3.5" strokeWidth={1.75} aria-hidden />
              </span>
            </div>
            <div className="mk-rise grid grid-cols-3 gap-6" style={d(5)}>
              <CourseCard id="dsgvo" status="progress" title="Data protection basics (DSGVO)" meta="5 lessons · 38 min" due="Due 15 Oct" pct={40} />
              <CourseCard id="fire-safety" status="new" title="Fire safety basics" meta="4 lessons · 25 min" due="Due 1 Oct" pct={0} />
              <CourseCard id="phishing" status="new" title="Phishing awareness" meta="4 lessons · 30 min" due="Due 20 Oct" pct={0} />
            </div>
          </div>
        </div>
      </div>
    </Screen>
  );
}
