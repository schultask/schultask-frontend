"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { TopBar } from "@/components/top-bar";
import { PageFrame, Reveal } from "@/components/page-frame";
import { Block } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Shared pieces of the three settings screens (Figma 86:1714, 86:2286, 39:1319): the page frame with its tabs,
// cards, a switch, and the load/error handling. Learners never reach these routes; managers read the company
// and privacy pages without editing; only admins see billing (the user model has no separate "owner" role).

export function useSettingsRole() {
  const { user } = useAuth();
  const roles = user?.userRoles.map((r) => r.role.name) ?? [];
  return { isAdmin: roles.includes("admin"), isManager: roles.includes("manager") };
}

export function SettingsFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { isAdmin } = useSettingsRole();
  const tabs = [
    { href: "/admin/settings", label: "Company" },
    ...(isAdmin ? [{ href: "/admin/settings/billing", label: "Plan and billing" }] : []),
    { href: "/admin/settings/privacy", label: "Data and privacy" },
    { href: "/admin/settings/guardrail-log", label: "AI guardrail log" },
  ];
  return (
    <PageFrame>
      <TopBar />
      <h1 className="text-[28px] font-bold text-foreground">Settings</h1>
      <nav aria-label="Settings" className="flex gap-6 border-b border-border">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={path === t.href ? "page" : undefined}
            className={cn("-mb-px border-b-2 pb-2 text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", path === t.href ? "border-primary font-semibold text-primary" : "border-transparent font-medium text-muted-foreground hover:text-foreground")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {children}
    </PageFrame>
  );
}

export function SettingsCard({ title, subtitle, children, className }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-6", className)}>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-bold text-foreground">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

export const fieldCls = "h-10 w-full rounded-lg border border-border bg-background px-3.5 text-[13px] text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-70";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-foreground">
      {label}
      {children}
      {hint && <span className="text-[11px] font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("flex h-5.5 w-9.5 shrink-0 items-center rounded-full p-0.5 outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60", checked ? "justify-end bg-primary" : "justify-start bg-input")}
    >
      <span className="size-4.5 rounded-full bg-background shadow-sm" />
    </button>
  );
}

export function SettingRow({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-[13px] font-semibold text-foreground">{title}</p>
        {text && <p className="text-xs text-muted-foreground">{text}</p>}
      </div>
      {children}
    </div>
  );
}

/** Loads one settings document; shows a skeleton, then the error card with a retry. */
export function useSettingsDoc<T>(path: string) {
  const { authFetch } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    let stale = false;
    setFailed(false);
    authFetch<T>(path)
      .then((d) => !stale && setData(d))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [authFetch, path, n]);
  return { data, failed, retry: () => setN((x) => x + 1) };
}

export function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
          <Block className="h-4 w-40 rounded" />
          <Block className="h-3 w-64 max-w-full rounded" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Block className="h-10 rounded-lg" />
            <Block className="h-10 rounded-lg" />
            <Block className="h-10 rounded-lg" />
            <Block className="h-10 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** The settings body: error card with a retry, else the skeleton until `data` arrives, then the content fades in. */
export function SettingsBody({ data, failed, retry, what, children }: { data: unknown; failed: boolean; retry: () => void; what: string; children: React.ReactNode }) {
  if (failed) return <LoadState failed retry={retry} what={what} />;
  return (
    <Reveal ready={!!data} skeleton={<SettingsSkeleton />}>
      {data ? children : null}
    </Reveal>
  );
}

export function LoadState({ failed, retry, what }: { failed: boolean; retry: () => void; what: string }) {
  return failed ? (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-12 text-center">
      <AlertCircle className="size-6 text-destructive" aria-hidden />
      <p className="text-sm text-foreground">{what} did not load.</p>
      <Button variant="outline" onClick={retry}>
        Try again
      </Button>
    </div>
  ) : (
    <div className="h-80 skeleton rounded-xl" aria-busy aria-label={`Loading ${what.toLowerCase()}`} />
  );
}
