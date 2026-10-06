import { AlertTriangle, BookOpen, CheckCircle2, Plus, Send, Users, type LucideIcon } from "lucide-react";
import { TopBar } from "@/components/top-bar";
import { ProgressRing } from "@/components/ui/progress-ring";
import { cn } from "@/lib/utils";
import { AppSidebar } from "./app-sidebar";
import { d } from "./mock-ui";
import { Screen } from "./screen";

// Figma "Admin · Dashboard" (54:2044), with fixed data. Markup and classes follow components/admin/dashboard.tsx and parts.tsx.
const NOW = new Date("2026-10-04T18:00:00");
const ACTIVITY = [32, 33, 20, 16, 34, 38, 36, 29, 20, 17, 36, 40, 42, 38, 21, 16, 36, 43, 44, 40, 29, 18, 34, 43, 46, 45, 40, 30, 22, 42];
const SPARK = [12, 15, 24, 25, 24, 14, 11, 22, 26, 25, 24, 27, 26, 25];
const TONES = {
  primary: { tile: "bg-primary-tint text-primary", stroke: "var(--primary)" },
  warning: { tile: "bg-warning-tint text-warning", stroke: "var(--warning)" },
  success: { tile: "bg-success-tint text-success", stroke: "var(--success)" },
  destructive: { tile: "bg-destructive-tint text-destructive", stroke: "var(--destructive)" },
};
const ATTENTION = [
  ["Lena Fischer", "Data protection basics (DSGVO) · 6 days late", "primary", "LF"],
  ["Jonas Weber", "Phishing awareness · 4 days late", "warning", "JW"],
  ["Mira Hoffmann", "Workplace safety · 3 days late", "success", "MH"],
] as const;

function Chip({ tone, children }: { tone: "success" | "warning" | "destructive"; children: React.ReactNode }) {
  const cls = { success: "bg-success-tint text-success", warning: "bg-warning-tint text-warning", destructive: "bg-destructive-tint text-destructive" }[tone];
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap", cls)}>{children}</span>;
}

// Smooth line through the points (Catmull-Rom turned into cubic Béziers).
function smooth(pts: [number, number][]) {
  return pts
    .map((p, i) => {
      if (i === 0) return `M${p[0]} ${p[1]}`;
      const p0 = pts[i - 2] ?? pts[i - 1];
      const p1 = pts[i - 1];
      const p3 = pts[i + 1] ?? p;
      const c1 = [p1[0] + (p[0] - p0[0]) / 6, p1[1] + (p[1] - p0[1]) / 6];
      const c2 = [p[0] - (p3[0] - p1[0]) / 6, p[1] - (p3[1] - p1[1]) / 6];
      return `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    })
    .join(" ");
}

function Spark({ stroke }: { stroke: string }) {
  const pts = SPARK.map((v, i): [number, number] => [2 + (i / (SPARK.length - 1)) * 96, 31 - ((v - 11) / 16) * 28]);
  return (
    <svg viewBox="0 0 100 34" preserveAspectRatio="none" className="h-8.5 w-full" fill="none" aria-hidden>
      <path d={smooth(pts)} pathLength={1} strokeDasharray={1} stroke={stroke} strokeWidth={1.75} strokeLinecap="round" className="mk-draw" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Kpi({ tone, icon: Icon, chip, label, value, spark, i }: { tone: keyof typeof TONES; icon: LucideIcon; chip: React.ReactNode; label: string; value: string; spark?: boolean; i: number }) {
  return (
    <div className="mk-rise flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-5.5" style={d(i + 3)}>
      <div className="flex items-center">
        <span className={cn("flex size-9 items-center justify-center rounded-[10px]", TONES[tone].tile)}>
          <Icon className="size-4.5" strokeWidth={1.75} aria-hidden />
        </span>
        <span className="flex-1" />
        {chip}
      </div>
      <div className="flex flex-col gap-0.5">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        <p className="text-[34px] leading-tight font-semibold tracking-tight text-foreground">{value}</p>
      </div>
      {spark ? <Spark stroke={TONES[tone].stroke} /> : <div className="h-8.5" />}
    </div>
  );
}

// The activity chart at the size the card gives it: 500 x 236, y from 15 to 60.
function Chart() {
  const W = 500;
  const H = 236;
  const left = 30;
  const top = 12;
  const bottom = H - 26;
  const y = (v: number) => top + ((60 - v) / 45) * (bottom - top);
  const pts = ACTIVITY.map((v, i): [number, number] => [left + (i / (ACTIVITY.length - 1)) * (W - left - 8), y(v)]);
  const line = smooth(pts);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-59 w-full" fill="none" aria-hidden>
      {[15, 30, 45, 60].map((v) => (
        <g key={v}>
          <line x1={left} x2={W} y1={y(v)} y2={y(v)} stroke="var(--border)" />
          <text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill="var(--muted-foreground)">
            {v}
          </text>
        </g>
      ))}
      {["Sep 5", "Sep 12", "Sep 19", "Sep 26", "Oct 3"].map((t, i) => (
        <text key={t} x={left + (i / 4) * (W - left - 8)} y={H - 6} textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"} fontSize={11} fill="var(--muted-foreground)">
          {t}
        </text>
      ))}
      <path d={`${line} L${W - 8} ${bottom} L${left} ${bottom} Z`} fill="var(--primary)" fillOpacity={0.12} className="mk-fade" />
      <path d={line} pathLength={1} strokeDasharray={1} stroke="var(--primary)" strokeWidth={2} className="mk-draw" />
    </svg>
  );
}

export function AdminScreen({ label, className }: { label: string; className?: string }) {
  return (
    <Screen label={label} width={1248} height={880} className={className}>
      <div className="flex h-full bg-background">
        <AppSidebar role="admin" active="dashboard" name="Julia Hartmann" initials="JH" />
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="mx-auto flex w-full max-w-336 flex-col gap-7 p-8">
            <TopBar now={NOW} className="mk-rise" />
            <div className="mk-rise flex flex-col gap-1.5" style={d(1)}>
              <h1 className="text-[38px] leading-tight font-semibold tracking-tight text-foreground">Team learning overview</h1>
              <p className="text-[15px] text-muted-foreground">Northwind GmbH · 48 learners · 8 published courses · updated just now</p>
            </div>
            <section className="mk-rise relative flex items-center gap-8 overflow-hidden rounded-3xl bg-[linear-gradient(160deg,var(--brand-from)_0%,var(--brand-to)_71.4%)] p-9 text-white" style={d(2)}>
              <div className="absolute -top-37.5 left-190 size-105 rounded-full bg-white/7" aria-hidden />
              <div className="absolute top-30 left-155 size-60 rounded-full bg-white/7" aria-hidden />
              <div className="relative flex max-w-150 flex-1 flex-col items-start gap-3.5">
                <p className="flex items-center gap-2 rounded-full bg-white/18 px-3 py-1.25 text-xs font-medium">
                  <span className="size-2 rounded-full bg-[#7de0b5]" aria-hidden />
                  On track this quarter
                </p>
                <h2 className="text-[32px] leading-tight font-bold tracking-tight">73% of assigned learning is on track</h2>
                <p className="text-[15px] leading-relaxed text-white/80">14 learners are overdue. A friendly reminder usually brings most of them back within a day.</p>
                <div className="flex gap-3">
                  <span className="mk-pulse flex items-center gap-2 rounded-lg bg-card px-4.5 py-2.75 text-sm font-semibold text-primary">
                    <Send className="size-4" aria-hidden />
                    Send reminders
                  </span>
                  <span className="flex items-center gap-2 rounded-lg bg-white/18 px-4.5 py-2.75 text-sm font-semibold">
                    <Plus className="size-4" aria-hidden />
                    Assign a course
                  </span>
                </div>
              </div>
              <div className="relative flex w-80 shrink-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5.5 text-foreground">
                <div className="flex items-center gap-4">
                  <ProgressRing value={73} size={92} strokeWidth={9} trackClassName="stroke-primary-tint">
                    <span className="text-xl font-bold">73%</span>
                  </ProgressRing>
                  <div className="flex flex-col gap-0.5">
                    <p className="text-xs font-medium text-muted-foreground">Q4 completion</p>
                    <p className="text-xl font-semibold tracking-tight">122 of 167</p>
                    <p className="text-xs text-muted-foreground">assignments</p>
                  </div>
                </div>
                <dl className="flex flex-col gap-2 text-[13px]">
                  {[
                    ["Completed", 122, "bg-success"],
                    ["In progress", 31, "bg-primary"],
                    ["Overdue", 14, "bg-destructive"],
                  ].map(([l, n, dot]) => (
                    <div key={l} className="flex items-center gap-2">
                      <span className={cn("size-2 rounded-full", dot as string)} aria-hidden />
                      <dt className="text-muted-foreground">{l}</dt>
                      <dd className="ml-auto font-semibold">{n}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
            <div className="grid grid-cols-4 gap-5">
              <Kpi i={0} tone="primary" icon={Users} label="Active learners today" value="42" chip={<Chip tone="success">+12%</Chip>} spark />
              <Kpi i={1} tone="success" icon={CheckCircle2} label="Completion rate" value="73%" chip={<Chip tone="success">+4 pts</Chip>} />
              <Kpi i={2} tone="destructive" icon={AlertTriangle} label="Overdue assignments" value="14" chip={<Chip tone="destructive">3 new</Chip>} />
              <Kpi i={3} tone="warning" icon={BookOpen} label="Published courses" value="8" chip={<Chip tone="warning">3 AI drafts</Chip>} />
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_360px] items-stretch gap-5">
              <section className="mk-rise flex flex-col gap-4 rounded-2xl border border-border bg-card p-6" style={d(7)}>
                <div className="flex items-center gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold tracking-tight text-foreground">Learning activity</h2>
                    <p className="text-[13px] text-muted-foreground">Daily active learners · last 30 days</p>
                  </div>
                  <span className="flex-1" />
                  <div className="flex gap-0.5 rounded-[10px] bg-secondary p-0.75">
                    {["7D", "30D", "90D"].map((r) => (
                      <span key={r} className={cn("rounded-lg px-3 py-1.25 text-xs", r === "30D" ? "bg-card font-semibold text-foreground" : "font-medium text-muted-foreground")}>
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
                <Chart />
              </section>
              <section className="mk-rise flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-5.5" style={d(8)}>
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">Needs attention</h2>
                  <span className="flex-1" />
                  <Chip tone="destructive">14 overdue</Chip>
                </div>
                <ul className="flex flex-col">
                  {ATTENTION.map(([n, c, tone, ini]) => (
                    <li key={n} className="flex items-center gap-3 border-t border-border py-3 first:border-0 first:pt-0">
                      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold", TONES[tone].tile)}>{ini}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{n}</p>
                        <p className="text-xs text-muted-foreground">{c}</p>
                      </div>
                      <span className="shrink-0 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground">Remind</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </div>
      </div>
    </Screen>
  );
}
