"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Check, Download, Link2, Trophy } from "lucide-react";
import type { CourseCompleteView } from "@/types/proposed";
import { useAuth } from "@/lib/auth-context";
import { downloadBlob } from "@/lib/download";
import { daysUntil, formatDay, formatLongDay } from "@/lib/learner-data";
import { useLearnerCourse } from "@/lib/use-learner-course";
import { CertificatePreview } from "@/components/learner/certificate";
import { CourseCover } from "@/components/course-cover";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ProgressRing } from "@/components/ui/progress-ring";
import { cn } from "@/lib/utils";

// Figma "Learner · Course complete" (70:1671): a hero with the result card, the certificate with its actions,
// what the learner can now do with per-module scores, and what to learn next.

const CONFETTI = [
  ["left-[3%] top-[8%]", "bg-[#ffd166]", "h-1.5 w-3.5 rotate-20"],
  ["left-[11%] top-[55%]", "bg-[#7de0b5]", "h-3.5 w-2.5 -rotate-30"],
  ["left-[27%] top-[4%]", "bg-[#ff8fa3]", "h-3.5 w-2.5 -rotate-50"],
  ["left-[46%] top-[3%]", "bg-white/40", "h-1.5 w-3.5 rotate-35"],
  ["left-[62%] top-[10%]", "bg-[#ffd166]", "h-3.5 w-2.5 -rotate-15"],
  ["left-[78%] top-[4%]", "bg-[#7de0b5]", "h-3.5 w-2.5 rotate-50"],
  ["left-[88%] top-[3%]", "bg-[#ff8fa3]", "h-1.5 w-3.5 -rotate-25"],
  ["left-[96%] top-[30%]", "bg-[#ffd166]", "h-3.5 w-2.5 -rotate-60"],
  ["left-[54%] top-[3%]", "bg-[#7de0b5]", "h-3.5 w-2.5 rotate-10"],
  ["left-[19%] top-[75%]", "bg-[#ff8fa3]", "h-1.5 w-3.5 -rotate-20"],
  ["left-[94%] top-[78%]", "bg-white/40", "h-3.5 w-2.5 -rotate-10"],
  ["left-[38%] top-[0%]", "bg-[#ffd166]", "h-3.5 w-2.5 -rotate-40"],
] as const;

const NEXT_CHIP = {
  assigned: { label: "Assigned", cls: "bg-warning-tint text-warning" },
  recommended: { label: "Recommended for you", cls: "bg-primary-tint text-primary" },
  new_in_catalog: { label: "New in your catalog", cls: "bg-success-tint text-success" },
} as const;

const card = "rounded-2xl border border-border bg-card p-6";

function ShareDialog({ certificateId }: { certificateId: string }) {
  const { authFetch } = useAuth();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      await authFetch(`/certificates/${certificateId}/share`, { method: "POST", body: { managerEmail: email.trim() } });
      setState("sent");
    } catch {
      setState("error");
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setState("idle");
      }}
    >
      <DialogTrigger asChild>
        <button type="button" className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
          Share with manager
        </button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={send} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Share with your manager</DialogTitle>
            <DialogDescription>We email a link to your certificate. They do not need an account to check it.</DialogDescription>
          </DialogHeader>
          {state === "sent" ? (
            <p className="text-sm text-success" role="status">
              Sent. Your manager now has the link.
            </p>
          ) : (
            <>
              <Input type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="manager@company.com" aria-label="Manager email" />
              {state === "error" && <p className="text-sm text-destructive">Couldn&rsquo;t send the link. Check the address and try again.</p>}
            </>
          )}
          <DialogFooter>
            {state === "sent" ? (
              <Button type="button" onClick={() => setOpen(false)}>
                Done
              </Button>
            ) : (
              <Button type="submit" disabled={state === "sending" || !email.trim()}>
                {state === "sending" ? "Sending…" : "Send link"}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CourseComplete() {
  const { enrollmentId: param } = useParams<{ enrollmentId: string }>();
  const { authFetch, authFetchBlob, user } = useAuth();
  const { view, error: viewError } = useLearnerCourse(param);
  const [data, setData] = useState<CourseCompleteView | null>(null);
  const [failed, setFailed] = useState(false);
  const [pdf, setPdf] = useState<"idle" | "loading" | "error">("idle");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!view) return;
    let current = true;
    authFetch<CourseCompleteView>(`/enrollments/${view.id}/complete`)
      .then((d) => current && setData(d))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [authFetch, view]);

  if (viewError || failed) {
    // The complete route may not exist yet. A learner who did finish must not be told to finish.
    const finished = !!view && (view.status === "completed" || view.progressPct >= 100);
    return (
      <div className="mx-auto flex w-full max-w-296 flex-col items-center gap-3 p-16 text-center">
        {viewError ? (
          <p className="text-sm text-destructive">{viewError}</p>
        ) : finished ? (
          <>
            <h1 className="text-xl font-semibold text-foreground">You finished {view.course.title}</h1>
            <p className="text-sm text-muted-foreground">Your certificate will be available soon.</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Your certificate isn&rsquo;t available yet. Finish every lesson and pass the final quiz first.</p>
        )}
        <Link href={view ? `/courses/${view.id}` : "/courses"} className="text-sm font-medium text-primary hover:underline">
          Back to the course
        </Link>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="mx-auto flex w-full max-w-296 flex-col gap-6 p-8">
        <div className="h-72 skeleton rounded-3xl" />
        <div className="grid gap-5 lg:grid-cols-[1fr_440px]">
          <div className="h-96 skeleton rounded-2xl" />
          <div className="h-96 skeleton rounded-2xl" />
        </div>
      </div>
    );
  }

  const { certificate: cert, finalQuiz } = data;
  const firstName = (user?.name ?? cert.holderName).split(/\s+/)[0];
  const early = view?.dueDate ? daysUntil(view.dueDate, new Date(`${cert.completedAt}T12:00:00`)) : null;
  const outcomes = view && view.learningOutcomes.length > 0 ? view.learningOutcomes : data.skills;
  const nextCourse = data.upNext[0];

  async function downloadPdf() {
    setPdf("loading");
    try {
      downloadBlob(await authFetchBlob(`/certificates/${cert.id}/pdf`), `${cert.id}.pdf`);
      setPdf("idle");
    } catch {
      setPdf("error");
    }
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(cert.verifyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <div className="mx-auto flex w-full max-w-296 flex-col gap-6 p-4 sm:p-8">
      <section className="relative flex flex-col items-start gap-8 overflow-hidden rounded-3xl bg-[linear-gradient(157.5deg,var(--brand-from)_0%,var(--brand-to)_71.4%)] p-6 text-white sm:p-10 lg:flex-row lg:items-center">
        {CONFETTI.map(([pos, color, shape]) => (
          <span key={pos} className={cn("absolute hidden rounded-[2px] sm:block", pos, color, shape)} aria-hidden />
        ))}
        <div className="relative flex max-w-150 flex-1 flex-col items-start gap-4">
          <p className="flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1.25 text-xs font-medium">
            <Trophy className="size-3.25" aria-hidden />
            Course complete
          </p>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[34px]">
            Well done, {firstName}! You finished {data.courseTitle}
          </h1>
          <p className="text-[15px] leading-relaxed text-white/85">
            You scored {finalQuiz.scorePct}% on the final quiz
            {early !== null && early > 0 ? ` and finished ${early} ${early === 1 ? "day" : "days"} before the deadline` : ""}. Your certificate is ready.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={downloadPdf}
              disabled={pdf === "loading"}
              className="flex items-center gap-2 rounded-lg bg-card px-4.5 py-2.75 text-sm font-semibold text-primary outline-none focus-visible:ring-[3px] focus-visible:ring-white/60 disabled:opacity-60"
            >
              <Download className="size-4" aria-hidden />
              Download certificate
            </button>
            {nextCourse && (
              <Link
                href={nextCourse.reason === "assigned" ? `/courses/${nextCourse.course.id}` : "/catalog"}
                className="flex items-center gap-2 rounded-lg bg-white/18 px-4.5 py-2.75 text-sm font-semibold outline-none hover:bg-white/25 focus-visible:ring-[3px] focus-visible:ring-white/60"
              >
                Start next course
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
          {pdf === "error" && <p className="text-sm text-white" role="alert">The PDF isn&rsquo;t available right now. Try again later.</p>}
        </div>
        <div className="relative flex w-full flex-col gap-4.5 rounded-2xl border border-border bg-card p-6 text-foreground lg:w-90">
          <div className="flex items-center gap-4">
            <ProgressRing value={finalQuiz.scorePct} size={96} strokeWidth={9} trackClassName="stroke-success-tint" arcClassName="stroke-success">
              <span className="text-[22px] font-bold">{finalQuiz.scorePct}%</span>
            </ProgressRing>
            <div className="flex flex-col items-start gap-0.5">
              <p className="text-xs font-medium text-muted-foreground">Final quiz</p>
              <p className="text-lg font-semibold tracking-tight">
                {finalQuiz.correctCount} of {finalQuiz.totalCount} right
              </p>
              <p className="mt-0.5 rounded-full bg-success-tint px-2.5 py-1 text-xs font-medium text-success">Passed · {finalQuiz.passMarkPct}% needed</p>
            </div>
          </div>
          <dl className="flex gap-2.5">
            {[
              [`${data.lessonsCompleted} / ${data.lessonCount}`, "Lessons"],
              [`${data.timeSpentMinutes} min`, "Time spent"],
              [`${data.streakDays} ${data.streakDays === 1 ? "day" : "days"}`, "Streak"],
            ].map(([value, label]) => (
              <div key={label} className="flex flex-1 flex-col gap-0.5 rounded-[10px] bg-secondary p-3">
                <dd className="text-[15px] font-semibold whitespace-nowrap">{value}</dd>
                <dt className="text-[11px] text-muted-foreground">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_440px]">
        <section className={cn(card, "flex flex-col gap-4")}>
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Your certificate</h2>
            <p className="text-[13px] text-muted-foreground">
              {cert.validUntil ? `Valid until ${formatLongDay(cert.validUntil)} · ` : ""}ID {cert.id}
            </p>
          </div>
          <CertificatePreview cert={cert} />
          <div className="flex flex-wrap items-center gap-2.5">
            <Button className="h-9" onClick={downloadPdf} disabled={pdf === "loading"}>
              {pdf === "loading" ? "Preparing…" : "Download PDF"}
            </Button>
            <Button variant="outline" className="h-9" onClick={copyLink}>
              {copied ? <Check aria-hidden /> : <Link2 aria-hidden />}
              {copied ? "Copied" : "Copy verify link"}
            </Button>
            <span className="flex-1" />
            <ShareDialog certificateId={cert.id} />
          </div>
        </section>

        <section className={cn(card, "flex flex-col gap-3.5")}>
          <h2 className="text-lg font-semibold tracking-tight">What you can now do</h2>
          <ul className="flex flex-col gap-2.5">
            {outcomes.map((o) => (
              <li key={o} className="flex items-center gap-2.5 text-sm font-medium">
                <span className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-success-tint text-success">
                  <Check className="size-3.25" strokeWidth={2.5} aria-hidden />
                </span>
                {o}
              </li>
            ))}
          </ul>
          {data.scoreByModule.length > 0 && (
            <>
              <div className="h-px bg-border" />
              <h3 className="text-[13px] font-semibold">Your scores by module</h3>
              {data.scoreByModule.map((m) => (
                <div key={m.moduleId} className="flex flex-col gap-1.5">
                  <p className="flex justify-between text-[13px]">
                    {m.title}
                    <span className="font-semibold">{m.scorePct}%</span>
                  </p>
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${m.scorePct}%`}>
                    <div className={cn("h-full rounded-full", m.scorePct >= 90 ? "bg-success" : "bg-warning")} style={{ width: `${m.scorePct}%` }} />
                  </div>
                </div>
              ))}
            </>
          )}
        </section>
      </div>

      {data.upNext.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold tracking-tight">Up next for you</h2>
          <ul className="grid gap-5 md:grid-cols-3">
            {data.upNext.map((n) => {
              const chip = NEXT_CHIP[n.reason];
              const c = n.course;
              return (
                <li key={c.id}>
                  <Link
                    href={n.reason === "assigned" ? `/courses/${c.id}` : "/catalog"}
                    className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card outline-none transition-shadow hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <div className="relative">
                      <CourseCover id={c.id} className="h-21 w-full" />
                      <span className={cn("absolute right-3.5 bottom-3.5 rounded-full px-2.5 py-1 text-xs font-medium", chip.cls)}>
                        {n.reason === "assigned" && n.dueDate ? `Assigned · due ${formatDay(n.dueDate)}` : chip.label}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 p-4.5">
                      <p className="text-[15px] font-semibold">{c.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.moduleCount} modules · {c.durationMinutes} min
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
