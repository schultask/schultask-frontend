"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Hammer,
  Store,
  GraduationCap,
  ChevronLeft,
  ShieldCheck,
  LogOut,
  BarChart3,
  ListChecks,
  Users,
  SlidersHorizontal,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { coursesLabel, isManagerOrAdmin } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

type NavKey = "dashboard" | "courses" | "catalog" | "builder" | "assignments" | "people" | "analytics" | "settings";

// `adminOnly` items are hidden from learners entirely (frontend UX gating
// only — the backend's CASL checks are the real boundary, same as
// isManagerOrAdmin below).
//
// Order and labels follow the Figma admin sidebar: Dashboard, My courses,
// Catalog, Builder, Assignments, People, Analytics, Settings (learners see
// the first two). `built: false` items are in the design but their page does
// not exist yet — they stay out of the nav until their phase ships (flip the
// flag then), so the sidebar never links to a 404.
export const NAV_ITEMS: {
  key: NavKey;
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  built: boolean;
  adminOnly?: boolean;
  // Builder is the only section with nested subroutes (/admin/courses/[id]/...) —
  // everything else here is a single flat page, so exact-match is correct for them.
  prefixMatch?: boolean;
}[] = [
  { key: "dashboard", href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, built: true },
  { key: "courses", href: "/courses", label: "My courses", icon: BookOpen, built: true },
  { key: "catalog", href: "/catalog", label: "Catalog", icon: Store, built: true, adminOnly: true },
  { key: "builder", href: "/admin/courses", label: "Builder", icon: Hammer, built: true, adminOnly: true, prefixMatch: true },
  { key: "assignments", href: "/admin/assignments", label: "Assignments", icon: ListChecks, built: true, adminOnly: true },
  { key: "people", href: "/admin/people", label: "People", icon: Users, built: true, adminOnly: true },
  { key: "analytics", href: "/analytics", label: "Analytics", icon: BarChart3, built: true, adminOnly: true },
  { key: "settings", href: "/admin/settings", label: "Settings", icon: SlidersHorizontal, built: true, adminOnly: true, prefixMatch: true },
];

// Single source of truth for "does this route get the app shell, and which
// nav item does it highlight" — read by AppShellGate (whether to render the
// shell at all) and by AppShell itself (which item to highlight). A route
// not covered here (/, /login, /courses/[enrollmentId] — the distraction-free
// lesson player) intentionally gets no shell. Every shell route now shares
// one light/dark theme (see components/theme-toggle.tsx) — the builder used
// to force its own fixed-light palette regardless of this toggle; it no
// longer does.
export function resolveShellRoute(pathname: string): NavKey | null {
  // Course details (/courses/[id]) and Course complete (/courses/[id]/complete) sit inside the
  // shell with "My courses" active; the lesson player (/courses/[id]/learn) is full screen.
  if (pathname.startsWith("/courses/")) {
    return pathname.split("/")[3] === "learn" ? null : "courses";
  }
  // Course Studio (/admin/studio, /admin/studio/[id]) is part of the builder.
  if (pathname.startsWith("/admin/studio")) return "builder";
  // The survey and essay answers of one course (/analytics/[id]/responses) belong to Analytics.
  if (pathname.startsWith("/analytics/")) return "analytics";
  const item = NAV_ITEMS.find((entry) =>
    entry.prefixMatch ? pathname.startsWith(entry.href) : pathname === entry.href,
  );
  return item?.key ?? null;
}

const COLLAPSE_STORAGE_KEY = "schultask:sidebar-collapsed";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

// Persistent icon+label sidebar (PLAN.md section 11 asked for this from day one;
// the app shipped through Phase 7 with a thin top nav instead — this replaces it).
// Below `lg` it's always icon-only (breakpoint classes, not state) — same as
// before. At `lg`+, `collapsed` (user-toggled, persisted to localStorage) lets
// it match the always-narrow mobile rail on demand instead of only by viewport.
export function AppShell({
  active,
  children,
}: {
  active: NavKey;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const showAdminNav = isManagerOrAdmin(user);
  const [collapsed, setCollapsed] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  // AppShell now lives in the root layout and persists across sidebar
  // navigation (see AppShellGate) instead of remounting per page, which is
  // what fixed the jarring "broken" nav feel — but that means <main> is the
  // same scroll container across routes too, so it needs an explicit reset;
  // a fresh mount used to give this for free.
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSE_STORAGE_KEY) === "1");
    } catch {
      // Private window / storage disabled — fall back to expanded, no crash.
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(COLLAPSE_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Nothing to persist to — the toggle still works for this page view.
      }
      return next;
    });
  }

  const labelClass = cn("hidden lg:inline", collapsed && "lg:hidden");
  // Inverse of labelClass — the logo mark shown only in the icon-only rail
  // (below `lg`, or at `lg`+ while collapsed), never alongside the full
  // wordmark: collapsed shows the logo, expanded shows the "Schultask" text.
  const logoMarkClass = cn("flex", !collapsed && "lg:hidden");

  return (
    <div className="flex h-dvh">
      <aside
        className={cn(
          "relative z-20 flex w-16 shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200",
          collapsed ? "lg:w-16" : "lg:w-64",
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center justify-center gap-2 px-2",
            !collapsed && "lg:justify-between lg:pl-4 lg:pr-7",
          )}
        >
          <Link
            href="/dashboard"
            className={cn("flex shrink-0 items-center", !collapsed && "lg:min-w-0 lg:shrink lg:overflow-hidden")}
          >
            <div
              className={cn(
                "size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
                logoMarkClass,
              )}
            >
              <GraduationCap className="size-4" strokeWidth={2} />
            </div>
            <span className={cn("font-logo text-3xl font-semibold text-foreground", labelClass)}>Schultask</span>
          </Link>
          <ThemeToggle className={cn("hidden", !collapsed && "lg:flex")} />
        </div>

        {/* Edge toggle — hidden below lg, where the sidebar is always icon-only anyway.
            top-8 = the h-16 header's vertical midpoint (32px from the aside's top,
            which is what `absolute`/`top-*` resolve against here — the header div
            itself isn't a positioning context); -translate-y-1/2 centers the button
            itself on that line, so it's exactly level with the logo/toggle, not
            centered on the sidebar's full height. */}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute top-8 right-0 hidden size-7 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full border border-border bg-card shadow-md transition-colors hover:bg-accent hover:shadow-lg lg:flex"
        >
          <ChevronLeft className={cn("size-4 text-foreground transition-transform", collapsed && "rotate-180")} />
        </button>

        <nav className={cn("flex flex-col gap-1 px-2 py-2", !collapsed && "lg:px-3")}>
          {NAV_ITEMS.filter((item) => item.built && (!item.adminOnly || showAdminNav)).map((item) => {
            const Icon = item.icon;
            const isActive = active === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  "flex h-9 items-center justify-center gap-3 rounded-[14px] px-2 text-sm font-medium transition-colors",
                  !collapsed && "lg:justify-start lg:px-3",
                  isActive
                    ? "bg-primary-tint text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Icon className="size-5 shrink-0" strokeWidth={1.75} />
                <span className={labelClass}>{item.key === "courses" ? coursesLabel(user) : item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex-1" />

        {showAdminNav && (
          <div className={cn("mx-2 my-1.5 hidden flex-col gap-2 rounded-2xl border border-border p-4", !collapsed && "lg:flex")}>
            <p className="text-sm font-semibold text-foreground">Course catalog</p>
            <p className="text-xs text-muted-foreground">License ready-made courses for your team.</p>
            <Button asChild size="sm" className="mt-0 self-start">
              <Link href="/catalog">Katalog ansehen</Link>
            </Button>
          </div>
        )}

        <div
          className={cn(
            "mx-2 my-1.5 hidden items-center gap-2 rounded-[14px] bg-primary-tint px-3 py-2 text-xs font-medium text-primary",
            !collapsed && "lg:flex",
          )}
        >
          <ShieldCheck className="size-3.5 shrink-0" strokeWidth={2} />
          <span className={labelClass}>Daten gehostet in Deutschland</span>
        </div>

        {user && (
          <div className="flex flex-col gap-3 border-t border-border p-3">
            <div className={cn("flex items-center justify-center gap-2", !collapsed && "lg:justify-start")}>
              <Avatar size="sm">
                <AvatarFallback className="bg-secondary text-[10px] font-medium text-secondary-foreground">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
              <span className={cn("truncate text-sm text-muted-foreground", labelClass)}>{user.name}</span>
            </div>
            <button
              type="button"
              className={cn(
                "flex items-center justify-center gap-2 rounded-md py-1.5 text-sm font-medium text-foreground outline-none transition-colors hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50",
                !collapsed && "lg:justify-start",
              )}
              onClick={async () => {
                await logout();
                router.replace("/login");
              }}
            >
              <LogOut className="size-4 shrink-0" strokeWidth={1.75} />
              <span className={labelClass}>Log out</span>
            </button>
          </div>
        )}
      </aside>

      <main ref={mainRef} className="flex flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable]">{children}</main>
    </div>
  );
}
