import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// The Figma "Top Statistics" tile: label, big value, and an optional
// pill on the trailing edge — either free text (e.g. "Advanced", "Top 10%")
// or a progress bar (Program Completion). Generalizes the ad-hoc Card
// markup previously duplicated across AdminDashboard/LearnerDashboard.
export function StatCard({
  label,
  value,
  pill,
  progressPct,
  className,
}: {
  label: string;
  value: string;
  pill?: string;
  progressPct?: number;
  className?: string;
}) {
  return (
    <Card className={cn("gap-2 rounded-xl p-4 shadow-sm", className)}>
      <span className="text-sm font-semibold text-muted-foreground">{label}</span>
      <div className="flex items-center justify-between gap-3">
        <span className="font-display text-2xl font-semibold tabular-nums tracking-tight text-foreground">
          {value}
        </span>
        {progressPct !== undefined ? (
          <div className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-success/15">
            <div
              className="h-full rounded-full bg-success"
              style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
            />
          </div>
        ) : pill ? (
          <span className="shrink-0 rounded-md bg-success/15 px-2 py-1 text-xs font-semibold whitespace-nowrap text-success">
            {pill}
          </span>
        ) : null}
      </div>
    </Card>
  );
}
