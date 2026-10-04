import type { LeaderboardEntry } from "@/types/shared";
import { initials } from "@/components/app-shell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const RANK_LABEL: Record<number, string> = { 1: "1st place", 2: "2nd place", 3: "3rd place" };

// Takes an already-sorted list (page sorts entries by points desc before
// passing them in) — rank is the row's position, not a stored field, so it
// can never drift out of sync with the points it's ranking.
export function LeaderboardCard({ entries, currentUserId }: { entries: LeaderboardEntry[]; currentUserId: string }) {
  return (
    <Card className="gap-0 overflow-hidden rounded-xl p-0 shadow-sm">
      <CardHeader className="border-b border-border px-4 py-4">
        <CardTitle className="text-base font-medium">Leaderboard</CardTitle>
        <CardDescription>Org-wide, by points.</CardDescription>
      </CardHeader>
      <div className="flex items-center gap-3 border-b border-border px-4 py-2 text-xs font-medium text-muted-foreground">
        <span className="w-6 shrink-0">#</span>
        <span className="flex-1">Name</span>
        <span>Points</span>
      </div>
      <CardContent className="flex flex-col gap-0 px-0">
        {entries.map((entry, index) => {
          const rank = index + 1;
          const isCurrentUser = entry.userId === currentUserId;
          return (
            <div
              key={entry.userId}
              className={cn(
                "flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0",
                isCurrentUser && "bg-primary/5",
              )}
            >
              <span className="w-6 shrink-0 text-sm font-medium text-muted-foreground">{rank}</span>
              <Avatar size="sm">
                <AvatarFallback className="bg-secondary font-medium text-secondary-foreground">
                  {initials(entry.userName)}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-1 min-w-0 flex-col">
                <span
                  className={cn(
                    "truncate text-sm",
                    isCurrentUser ? "font-semibold text-foreground" : "text-foreground/80",
                  )}
                >
                  {entry.userName}
                </span>
                {RANK_LABEL[rank] && (
                  <span className="w-fit rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-medium text-success">
                    {RANK_LABEL[rank]}
                  </span>
                )}
              </div>
              <span className="text-sm font-medium tabular-nums text-foreground">
                {entry.points.toLocaleString()}
              </span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
