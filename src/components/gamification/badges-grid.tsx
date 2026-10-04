import { Award, CheckCircle2, Medal, Star, Target, Zap, type LucideIcon } from "lucide-react";
import type { BadgeIconKey, GamificationBadge } from "@/types/shared";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// String key → icon, since the mock JSON (and eventually a real API
// response) can't hold a component reference.
const BADGE_ICONS: Record<BadgeIconKey, LucideIcon> = {
  check: CheckCircle2,
  zap: Zap,
  target: Target,
  star: Star,
  award: Award,
  medal: Medal,
};

export function BadgesGrid({ badges }: { badges: GamificationBadge[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Achievements</CardTitle>
        <CardDescription>
          {badges.filter((b) => b.unlocked).length} of {badges.length} unlocked.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {badges.map((badge) => {
            const Icon = BADGE_ICONS[badge.icon];
            return (
              <div key={badge.id} className="flex flex-col items-center gap-1.5 text-center">
                <div
                  className={cn(
                    "flex size-12 items-center justify-center rounded-full",
                    badge.unlocked ? "bg-chart-2/15 text-chart-2" : "bg-muted text-muted-foreground/50",
                  )}
                >
                  <Icon className="size-5" strokeWidth={2} />
                </div>
                <span
                  className={cn(
                    "text-[11px] leading-tight",
                    badge.unlocked ? "text-foreground/80" : "text-muted-foreground",
                  )}
                >
                  {badge.label}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
