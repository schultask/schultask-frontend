"use client";

import { useEffect, useState } from "react";
import { Bell, Search } from "lucide-react";
import { cn } from "@/lib/utils";

// Figma "Top bar": today's date on the left, a "Search courses" pill and the
// notification bell on the right. Pages with a page-title header instead of
// a date row (People, Assignments, Settings) do not use it.
//
// Behaviour comes from props so each phase wires only what exists:
//  - `onSearch` (phase 25/26): without it the field is still typeable but
//    filters nothing, so pages should pass it as soon as they have a list.
//  - `onBellClick` + `unreadCount` (phase 24, notifications menu). The badge
//    shows the count, "9+" above nine, and is hidden at zero (spec).

function formatToday(now: Date) {
  const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(now);
  const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" }).format(now);
  return `${weekday}, ${dayMonth}`.toUpperCase();
}

export function TopBar({
  now,
  searchPlaceholder = "Search courses",
  onSearch,
  onBellClick,
  unreadCount = 0,
  className,
}: {
  /** Defaults to the client clock; pass a fixed date for stories and tests. */
  now?: Date;
  searchPlaceholder?: string;
  onSearch?: (query: string) => void;
  onBellClick?: () => void;
  unreadCount?: number;
  className?: string;
}) {
  // The server cannot know the visitor's date or time zone, so the label is
  // filled in after mount; this also avoids a hydration mismatch at midnight.
  const [label, setLabel] = useState(now ? formatToday(now) : "");
  useEffect(() => {
    if (!now) setLabel(formatToday(new Date()));
  }, [now]);

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <p className="min-h-4 text-xs font-medium tracking-[0.08em] text-muted-foreground">{label}</p>
      <div className="flex-1" />
      <label className="flex w-65 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-sm text-muted-foreground focus-within:ring-[3px] focus-within:ring-ring/50">
        <Search className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
        <input
          type="search"
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          onChange={(e) => onSearch?.(e.target.value)}
          className="w-full min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      <button
        type="button"
        onClick={onBellClick}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        className="relative flex size-9.5 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <Bell className="size-4" strokeWidth={1.75} aria-hidden />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4.5 font-semibold text-primary-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
