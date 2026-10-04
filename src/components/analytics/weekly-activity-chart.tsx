"use client";

import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { WeeklyActivityPoint } from "@/types/shared";

const AXIS_TICK = { fill: "var(--foreground)", fillOpacity: 0.6, fontSize: 12 };

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });

function weekdayLabel(isoDate: ReactNode): string {
  return WEEKDAY_FORMATTER.format(new Date(`${isoDate}T00:00:00Z`));
}

// Learner-facing equivalent of DauChart — same {date,count} shape (real,
// from GET /analytics/me/weekly-activity, aggregated server-side from this
// user's own LearningEvent rows), rendered as a bar chart (Figma's "Weekly
// Activities" widget is a bar chart, not a line) with weekday tick labels
// instead of raw ISO dates.
export function WeeklyActivityChart({ data }: { data: WeeklyActivityPoint[] }) {
  const hasActivity = data.some((point) => point.count > 0);

  if (!hasActivity) {
    return (
      <p className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        No activity yet this week — complete a lesson to see it here.
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={224}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={weekdayLabel}
          tick={AXIS_TICK}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
        />
        <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <Tooltip
          labelFormatter={weekdayLabel}
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            boxShadow: "none",
          }}
          labelStyle={{ color: "var(--foreground)" }}
          itemStyle={{ color: "var(--foreground)" }}
        />
        <Bar dataKey="count" name="Activity" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
