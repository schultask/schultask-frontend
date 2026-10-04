import { Crown, Lock } from "lucide-react";
import { LEVELS, type LevelProgress } from "@/lib/gamification-levels";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

// Takes derived LevelProgress, not raw mock data — the page computes that
// via getLevelProgress(points), so this component doesn't care whether the
// points came from mock data or a real fetch.
export function PointsLevelCard({ progress }: { progress: LevelProgress }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your progress</CardTitle>
        <CardDescription>Points earned from completed lessons and courses.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-display text-4xl font-bold tabular-nums tracking-tight text-foreground">
              {progress.points.toLocaleString()}
            </span>
            <p className="text-sm text-muted-foreground">points</p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-chart-2/15 px-3 py-1.5 text-chart-2">
            <Crown className="size-4" strokeWidth={2} />
            <span className="text-sm font-semibold whitespace-nowrap">
              Level {progress.level} · {progress.levelTitle}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Progress value={progress.progressPct} />
          <p className="text-xs text-muted-foreground">
            {progress.nextLevelMinPoints === null
              ? "Highest level reached"
              : `${progress.pointsToNextLevel.toLocaleString()} points to level ${progress.level + 1}`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {LEVELS.map((tier) => {
            const reached = tier.level <= progress.level;
            return (
              <div
                key={tier.level}
                title={`Level ${tier.level} · ${tier.title} (${tier.minPoints.toLocaleString()} pts)`}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg border px-1.5 py-2 text-center",
                  reached ? "border-primary/30 bg-primary/10" : "border-border bg-muted/40",
                )}
              >
                {reached ? (
                  <span className="text-xs font-semibold text-primary">{tier.level}</span>
                ) : (
                  <Lock className="size-3 text-muted-foreground" strokeWidth={2} />
                )}
                <span
                  className={cn(
                    "w-full truncate text-[10px] leading-tight",
                    reached ? "text-foreground/80" : "text-muted-foreground",
                  )}
                >
                  {tier.title}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
