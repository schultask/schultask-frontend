import { ArrowLeft, Award, Calendar, Check, ChevronDown, ChevronRight, ChevronUp, Clock, FileText, Lock, Play } from "lucide-react";
import { ProgressRing } from "@/components/ui/progress-ring";
import { cn } from "@/lib/utils";
import { AppSidebar } from "./app-sidebar";
import { d } from "./mock-ui";
import { Screen } from "./screen";

// Figma "Learner · Course details" (51:1470), with fixed data. Markup and classes follow components/learner/course-details.tsx.
function Rail({ children, i }: { children: React.ReactNode; i: number }) {
  return (
    <div className="mk-rise flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-5" style={d(i)}>
      {children}
    </div>
  );
}

const Dot = ({ kind }: { kind: "done" | "now" | "todo" }) =>
  kind === "done" ? (
    <span className="flex size-6 items-center justify-center rounded-full bg-success text-primary-foreground">
      <Check className="size-3.5" strokeWidth={2.5} />
    </span>
  ) : kind === "now" ? (
    <span className="flex size-6 items-center justify-center rounded-full border-2 border-primary bg-primary-tint text-primary">
      <Play className="size-2.5 fill-current" />
    </span>
  ) : (
    <span className="size-6 rounded-full border-2 border-input bg-card" />
  );

export function CourseScreen({ label, className }: { label: string; className?: string }) {
  return (
    <Screen label={label} width={1248} height={880} className={className}>
      <div className="flex h-full bg-background">
        <AppSidebar role="learner" active="courses" name="Anna Schneider" initials="AS" />
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="mx-auto flex w-full max-w-296 flex-col gap-6 p-8">
            <nav className="mk-rise flex items-center gap-2 text-sm">
              <span className="flex size-8.5 items-center justify-center rounded-full border border-border bg-card">
                <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="text-muted-foreground">My courses</span>
              <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
              <span className="font-medium text-foreground">Data protection basics (DSGVO)</span>
            </nav>
            <section className="mk-rise relative flex items-center gap-8 overflow-hidden rounded-[20px] bg-[linear-gradient(164.5deg,var(--brand-from)_0%,var(--brand-to)_70.922%)] px-10 py-9 text-white" style={d(1)}>
              <div className="absolute -top-47.5 right-0 size-110 rounded-full bg-white/7" aria-hidden />
              <div className="absolute top-37.5 right-90 size-60 rounded-full bg-white/7" aria-hidden />
              <div className="relative flex min-w-0 flex-1 flex-col items-start gap-3.5 max-w-160">
                <ul className="flex flex-wrap gap-2">
                  {["Compliance", "Beginner", "5 lessons", "38 min"].map((t) => (
                    <li key={t} className="rounded-full bg-white/16 px-3 py-1.25 text-xs font-medium">
                      {t}
                    </li>
                  ))}
                </ul>
                <h1 className="text-[38px] leading-tight font-semibold tracking-tight">Data protection basics (DSGVO)</h1>
                <p className="text-[15px]">What counts as personal data, which reasons allow you to process it, and what to do when someone asks for their data.</p>
                <p className="flex items-center gap-2.5 text-[13px]">
                  <span className="flex size-7 items-center justify-center rounded-full bg-white text-[10px] font-semibold text-primary">JH</span>
                  Created by Julia Hartmann · updated 28 Sep 2026
                </p>
              </div>
              <div className="relative shrink-0">
                <ProgressRing value={40} size={150} strokeWidth={12} trackClassName="stroke-white/25" arcClassName="stroke-white mk-fade">
                  <span className="text-[32px] leading-none font-semibold tracking-tight">40%</span>
                  <span className="mt-1 text-xs">complete</span>
                </ProgressRing>
              </div>
            </section>
            <div className="grid grid-cols-[minmax(0,1fr)_312px] items-start gap-8">
              <section className="flex min-w-0 flex-col gap-4">
                <div className="mk-rise flex items-center justify-between" style={d(2)}>
                  <div>
                    <h2 className="text-[22px] font-semibold tracking-tight text-foreground">Course content</h2>
                    <p className="text-[13px] text-muted-foreground">3 modules · 5 lessons · 38 min</p>
                  </div>
                  <span className="text-sm font-medium text-primary">Expand all</span>
                </div>
                <ul className="mk-rise flex flex-wrap gap-5 text-[13px] text-muted-foreground" style={d(3)}>
                  <li className="flex items-center gap-2"><span className="flex size-4.5 items-center justify-center rounded-full bg-success text-primary-foreground"><Check className="size-2.5" strokeWidth={3} /></span>Completed</li>
                  <li className="flex items-center gap-2"><span className="flex size-4.5 items-center justify-center rounded-full bg-primary text-primary-foreground"><Play className="size-2 fill-current" /></span>In progress</li>
                  <li className="flex items-center gap-2"><span className="size-4.5 rounded-full border-2 border-input bg-card" />Not started</li>
                  <li className="flex items-center gap-2"><span className="flex size-4.5 items-center justify-center rounded-full bg-secondary"><Lock className="size-2.5" /></span>Locked</li>
                </ul>
                <div className="flex flex-col gap-4">
                  <div className="mk-rise overflow-hidden rounded-[14px] border border-border bg-card" style={d(4)}>
                    <div className="flex items-center gap-3.5 px-5 py-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success text-primary-foreground"><Check className="size-5" strokeWidth={2.5} /></span>
                      <span className="flex flex-col">
                        <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Module 1</span>
                        <span className="text-[17px] font-semibold text-foreground">Basics</span>
                      </span>
                      <span className="flex-1" />
                      <span className="rounded-full bg-success-tint px-2.5 py-1 text-xs font-medium text-success">Completed · 2/2</span>
                      <ChevronDown className="size-5 text-muted-foreground" strokeWidth={1.75} />
                    </div>
                  </div>
                  <div className="mk-rise overflow-hidden rounded-[14px] border-[1.5px] border-primary bg-card" style={d(5)}>
                    <div className="flex items-center gap-3.5 px-5 py-4">
                      <ProgressRing value={25} size={40} strokeWidth={4} trackClassName="stroke-primary-tint" arcClassName="mk-fade">
                        <span className="text-sm font-semibold text-primary">2</span>
                      </ProgressRing>
                      <span className="flex flex-col">
                        <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Module 2</span>
                        <span className="text-[17px] font-semibold text-foreground">Lawful reasons</span>
                      </span>
                      <span className="flex-1" />
                      <span className="rounded-full bg-primary-tint px-2.5 py-1 text-xs font-medium text-primary">In progress · 0/2</span>
                      <ChevronUp className="size-5 text-muted-foreground" strokeWidth={1.75} />
                    </div>
                    <div className="h-px bg-border" />
                    <ul className="flex flex-col px-5 pt-2 pb-3">
                      {[
                        ["Lawful reasons for processing", "Reading · 8 min", "now"],
                        ["Consent and contracts", "Video · 5 min", "todo"],
                      ].map(([t, m, k], i) => (
                        <li key={t} className="flex">
                          <span className="flex w-10 shrink-0 flex-col items-center">
                            <span className={cn("h-5 w-px", i > 0 && "bg-border")} />
                            <Dot kind={k as "now" | "todo"} />
                            <span className={cn("w-px flex-1", i < 1 && "bg-border")} />
                          </span>
                          <span className={cn("flex h-16 min-w-0 flex-1 items-center gap-3 rounded-[10px] pr-4 pl-3", k === "now" && "bg-primary-tint")}>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="truncate text-[15px] font-medium text-foreground">{t}</span>
                              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <FileText className="size-3" strokeWidth={1.75} />
                                {m}
                              </span>
                            </span>
                            {k === "now" ? (
                              <span className="mk-pulse flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-1.5 text-[13px] font-medium text-primary-foreground">
                                <Play className="size-3 fill-current" />
                                Resume
                              </span>
                            ) : (
                              <ChevronRight className="size-4 text-muted-foreground" strokeWidth={1.75} />
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mk-rise overflow-hidden rounded-[14px] border border-border bg-card" style={d(6)}>
                    <div className="flex items-center gap-3.5 px-5 py-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground"><Lock className="size-4.5" /></span>
                      <span className="flex flex-col text-muted-foreground">
                        <span className="text-[11px] font-medium tracking-wide uppercase">Module 3</span>
                        <span className="text-[17px] font-semibold">In practice</span>
                      </span>
                      <span className="flex-1" />
                      <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">Unlocks after Module 2</span>
                      <ChevronDown className="size-5 text-muted-foreground" strokeWidth={1.75} />
                    </div>
                  </div>
                </div>
              </section>
              <aside className="flex flex-col gap-4">
                <Rail i={4}>
                  <p className="text-[11px] font-medium tracking-[0.1em] text-muted-foreground">UP NEXT</p>
                  <p className="text-[17px] font-semibold tracking-tight text-foreground">Lawful reasons for processing</p>
                  <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><Clock className="size-3.5" strokeWidth={1.75} />Reading · 8 min</p>
                  <span className="flex items-center justify-center gap-2 rounded-[10px] bg-primary py-3 text-[15px] font-semibold text-primary-foreground"><Play className="size-3.5 fill-current" />Resume lesson</span>
                </Rail>
                <Rail i={5}>
                  <p className="text-[15px] font-semibold text-foreground">Your progress</p>
                  <div className="flex gap-1.5">
                    {["bg-primary", "bg-primary", "bg-primary-tint", "bg-secondary", "bg-secondary"].map((c, i) => <span key={i} className={cn("h-2 flex-1 rounded", c)} />)}
                  </div>
                  <p className="flex justify-between text-[13px]"><span className="text-muted-foreground">Lessons</span><span className="font-medium text-foreground">2 of 5</span></p>
                  <p className="flex justify-between text-[13px]"><span className="text-muted-foreground">Time left</span><span className="font-medium text-foreground">about 22 min</span></p>
                </Rail>
                <Rail i={6}>
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-[10px] bg-warning-tint text-warning"><Calendar className="size-5" strokeWidth={1.75} /></span>
                    <span className="flex flex-col"><span className="text-sm font-semibold text-foreground">Due 15 Oct 2026</span><span className="text-xs text-muted-foreground">11 days left</span></span>
                  </div>
                </Rail>
                <Rail i={7}>
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-secondary text-muted-foreground"><Award className="size-5" strokeWidth={1.75} /></span>
                    <span className="flex flex-col"><span className="text-sm font-semibold text-foreground">Certificate</span><span className="text-xs text-muted-foreground">Finish all 5 lessons to unlock it.</span></span>
                  </div>
                </Rail>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </Screen>
  );
}
