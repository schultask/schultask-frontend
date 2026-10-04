"use client";

import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { LucideIcon } from "lucide-react";
import type { WeeklyActivityPoint } from "@/types/shared";
import { cn } from "@/lib/utils";

// Small parts shared by the admin screens: the tone pairs the design cycles through for avatars and
// icon tiles, a card shell, and the two chart shapes (sparkline, area chart with tooltip).

export const TONES = [
  { tile: "bg-primary-tint text-primary", stroke: "var(--primary)" },
  { tile: "bg-warning-tint text-warning", stroke: "var(--warning)" },
  { tile: "bg-success-tint text-success", stroke: "var(--success)" },
  { tile: "bg-destructive-tint text-destructive", stroke: "var(--destructive)" },
] as const;
export type Tone = (typeof TONES)[number];

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("rounded-2xl border border-border bg-card p-6", className)}>{children}</section>;
}

export function CardHead({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
        {subtitle && <p className="text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      <span className="flex-1" />
      {right}
    </div>
  );
}

export function Chip({ tone, children }: { tone: "success" | "warning" | "destructive" | "primary" | "neutral"; children: React.ReactNode }) {
  const cls = {
    success: "bg-success-tint text-success",
    warning: "bg-warning-tint text-warning",
    destructive: "bg-destructive-tint text-destructive",
    primary: "bg-primary-tint text-primary",
    neutral: "bg-secondary text-muted-foreground",
  }[tone];
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap", cls)}>{children}</span>;
}

export function Sparkline({ values, stroke }: { values: number[]; stroke: string }) {
  if (values.length < 2) return <div className="h-8.5" />;
  const data = values.map((v, i) => ({ i, v }));
  return (
    <div className="h-8.5 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 3, right: 2, bottom: 3, left: 2 }}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Line type="monotone" dataKey="v" stroke={stroke} strokeWidth={1.75} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const parse = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const shortDay = (iso: string) => `${MONTHS[parse(iso).getUTCMonth()]} ${parse(iso).getUTCDate()}`;
const longDay = (iso: string) => `${DAYS[parse(iso).getUTCDay()]}, ${parse(iso).getUTCDate()} ${MONTHS[parse(iso).getUTCMonth()]}`;

export function ActivityChart({ data, label = "active learners" }: { data: WeeklyActivityPoint[]; label?: string }) {
  if (data.length < 2) {
    return <p className="flex h-59 items-center justify-center text-sm text-muted-foreground">Not enough activity yet for a trend.</p>;
  }
  return (
    <div className="h-59 w-full" role="img" aria-label={`Daily ${label}, ${data.length} days`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.18} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDay} minTickGap={36} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ stroke: "var(--primary)", strokeWidth: 1 }}
            content={({ active, payload }) =>
              active && payload?.[0] ? (
                <div className="rounded-[10px] bg-foreground px-3 py-2 text-background">
                  <p className="text-[11px]">{longDay(payload[0].payload.date)}</p>
                  <p className="text-[13px] font-semibold">
                    {payload[0].value} {label}
                  </p>
                </div>
              ) : null
            }
          />
          <Area type="monotone" dataKey="count" stroke="var(--primary)" strokeWidth={2} fill="url(#activityFill)" activeDot={{ r: 5, fill: "var(--card)", stroke: "var(--primary)", strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Peak day, daily average and the weekend dip, worked out from the daily series. */
export function activityStats(data: WeeklyActivityPoint[]) {
  if (data.length === 0) return null;
  const counts = data.map((d) => d.count);
  const peak = Math.max(...counts);
  const avg = counts.reduce((a, b) => a + b, 0) / counts.length;
  const weekend = data.filter((d) => [0, 6].includes(parse(d.date).getUTCDay())).map((d) => d.count);
  const weekday = data.filter((d) => ![0, 6].includes(parse(d.date).getUTCDay())).map((d) => d.count);
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const dip = weekend.length && weekday.length && mean(weekday) > 0 ? Math.round(((mean(weekend) - mean(weekday)) / mean(weekday)) * 100) : null;
  return { peak, avg: Math.round(avg), dip };
}

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

/** "12 min ago", "3 h ago", "Yesterday", "5 days ago". */
export function timeAgo(iso: string, now: Date) {
  const mins = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${Math.max(mins, 1)} min ago`;
  if (mins < 24 * 60) return `${Math.floor(mins / 60)} h ago`;
  if (mins < 48 * 60) return "Yesterday";
  return `${Math.floor(mins / (24 * 60))} days ago`;
}

export function Kpi({ tone, icon: Icon, chip, label, value, spark }: { tone: (typeof TONES)[number]; icon: LucideIcon; chip?: React.ReactNode; label: string; value: string; spark?: number[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-5.5">
      <div className="flex items-center">
        <span className={cn("flex size-9 items-center justify-center rounded-[10px]", tone.tile)}>
          <Icon className="size-4.5" strokeWidth={1.75} aria-hidden />
        </span>
        <span className="flex-1" />
        {chip}
      </div>
      <div className="flex flex-col gap-0.5">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        <p className="text-[34px] leading-tight font-semibold tracking-tight text-foreground">{value}</p>
      </div>
      {spark ? <Sparkline values={spark} stroke={tone.stroke} /> : <div className="h-8.5" />}
    </div>
  );
}


export const signed = (n: number, unit: string) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}${unit}`;

/** Slim 100px progress bar with the percentage beside it (people and assignments tables). */
export function PctBar({ pct }: { pct: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-1.5 w-25 overflow-hidden rounded-[3px] bg-secondary" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
        <div className="h-full rounded-[3px] bg-primary" style={{ width: `${Math.max(pct, 1)}%` }} />
      </div>
      <span className="text-xs text-muted-foreground">{pct}%</span>
    </div>
  );
}

/** "15 Oct 2026". Dates are plain calendar days, so they are read as UTC and never shift. */
export function dayLabel(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso.slice(0, 10)));
}

/** "Today", "Yesterday", "5 days ago", or "Never". */
export function lastActive(iso: string | null | undefined, now = new Date()) {
  if (!iso) return "Never";
  const day = (d: Date) => Math.floor(d.getTime() / 86_400_000 - d.getTimezoneOffset() / 1440);
  const diff = day(now) - day(new Date(iso));
  return diff <= 0 ? "Today" : diff === 1 ? "Yesterday" : `${diff} days ago`;
}
