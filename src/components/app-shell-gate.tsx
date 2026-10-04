"use client";

import { usePathname } from "next/navigation";
import { AppShell, resolveShellRoute } from "@/components/app-shell";

// Lives in the root layout (see layout.tsx) instead of being instantiated
// fresh inside every page — that used to make the sidebar fully unmount and
// remount on every nav click (visible as a collapse-state flash/jump), since
// each page.tsx rendered its own <AppShell>. Mounting it once here lets it
// persist across client-side navigation like any other shared layout chrome.
export function AppShellGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const active = resolveShellRoute(pathname);

  if (!active) return <>{children}</>;

  return <AppShell active={active}>{children}</AppShell>;
}
