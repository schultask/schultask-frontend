import { BarChart3, BookOpen, ChevronLeft, Hammer, LayoutDashboard, ListChecks, LogOut, ShieldCheck, SlidersHorizontal, Store, Sun, Users } from "lucide-react";
import { cn } from "@/lib/utils";

// The app's expanded sidebar (components/app-shell.tsx) with fixed content, for the landing mockups.
const LEARNER = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "courses", label: "My learning", icon: BookOpen },
];
const ADMIN = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "courses", label: "My courses", icon: BookOpen },
  { key: "catalog", label: "Catalog", icon: Store },
  { key: "builder", label: "Builder", icon: Hammer },
  { key: "assignments", label: "Assignments", icon: ListChecks },
  { key: "people", label: "People", icon: Users },
  { key: "analytics", label: "Analytics", icon: BarChart3 },
  { key: "settings", label: "Settings", icon: SlidersHorizontal },
];

export function AppSidebar({ role, active, name, initials }: { role: "learner" | "admin"; active: string; name: string; initials: string }) {
  return (
    <aside className="relative z-20 flex h-full w-64 shrink-0 flex-col border-r border-border bg-card">
      <div className="flex h-16 items-center justify-between pr-7 pl-4">
        <span className="font-logo text-3xl font-semibold text-foreground">Schultask</span>
        <span className="flex size-8 items-center justify-center rounded-[10px] text-foreground">
          <Sun className="size-4" strokeWidth={1.75} aria-hidden />
        </span>
      </div>
      <span className="absolute top-8 right-0 flex size-7 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full border border-border bg-card shadow-md">
        <ChevronLeft className="size-4 text-foreground" />
      </span>
      <nav className="flex flex-col gap-1 px-3 py-2">
        {(role === "admin" ? ADMIN : LEARNER).map(({ key, label, icon: Icon }) => (
          <span
            key={key}
            className={cn(
              "flex h-9 items-center gap-3 rounded-[14px] px-3 text-sm font-medium",
              key === active ? "bg-primary-tint text-primary" : "text-muted-foreground",
            )}
          >
            <Icon className="size-5 shrink-0" strokeWidth={1.75} />
            {label}
          </span>
        ))}
      </nav>
      <div className="flex-1" />
      {role === "admin" && (
        <div className="mx-2 my-1.5 flex flex-col gap-2 rounded-2xl border border-border p-4">
          <p className="text-sm font-semibold text-foreground">Course catalog</p>
          <p className="text-xs text-muted-foreground">License ready-made courses for your team.</p>
          <span className="self-start rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">Katalog ansehen</span>
        </div>
      )}
      <div className="mx-2 my-1.5 flex items-center gap-2 rounded-[14px] bg-primary-tint px-3 py-2 text-xs font-medium text-primary">
        <ShieldCheck className="size-3.5 shrink-0" strokeWidth={2} />
        Daten gehostet in Deutschland
      </div>
      <div className="flex flex-col gap-3 border-t border-border p-3">
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-full bg-secondary text-[10px] font-medium text-secondary-foreground">{initials}</span>
          <span className="truncate text-sm text-muted-foreground">{name}</span>
        </div>
        <span className="flex items-center gap-2 py-1.5 text-sm font-medium text-foreground">
          <LogOut className="size-4 shrink-0" strokeWidth={1.75} />
          Log out
        </span>
      </div>
    </aside>
  );
}
