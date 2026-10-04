"use client";

import { BuilderHeaderBar } from "@/components/builder-header-bar";
import { BuilderBreadcrumb, type Crumb } from "@/components/builder-breadcrumb";
import { cn } from "@/lib/utils";

// Header shared by the three Studio screens: the same breadcrumb as the rest of the builder, an optional status
// chip, and a slot on the right. The page title is for screen readers; the breadcrumb is what people see.

export function StudioHeader({ title, trail, chip, chipTone = "neutral", right }: { title: string; trail: Crumb[]; chip?: string; chipTone?: "neutral" | "warning"; right?: React.ReactNode }) {
  return (
    <BuilderHeaderBar>
      <h1 className="sr-only">{title}</h1>
      <BuilderBreadcrumb trail={trail} />
      {chip && <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", chipTone === "warning" ? "bg-warning-tint text-warning" : "bg-secondary text-muted-foreground")}>{chip}</span>}
      <span className="flex-1" />
      {right}
    </BuilderHeaderBar>
  );
}

export const outlineBtn = "flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2.25 text-[13px] font-medium text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50";
