import { Check, Clock, Heart, Lock, Plus, ShieldCheck, Sparkles, Users, type LucideIcon } from "lucide-react";
import { TopBar } from "@/components/top-bar";
import { cn } from "@/lib/utils";
import { d } from "./mock-ui";
import { Screen } from "./screen";

// Figma "Admin · Catalog" (66:1618), main area only, with fixed data. Markup and classes follow components/admin/catalog.tsx.
const NOW = new Date("2026-10-04T18:00:00");
const CATEGORIES = ["All", "Data protection", "Security", "Safety", "AI at work", "HR and law"];
const COURSES: { title: string; summary: string; meta: string; langs: string; tile: string; icon: LucideIcon; licensed?: boolean }[] = [
  { title: "Data protection basics (DSGVO)", summary: "The essentials every employee needs to know about personal data.", meta: "3 modules · 38 min", langs: "DE EN", tile: "bg-primary-tint text-primary", icon: ShieldCheck },
  { title: "Phishing awareness", summary: "Spot fake emails and links before they cause damage.", meta: "4 modules · 30 min", langs: "DE EN", tile: "bg-destructive-tint text-destructive", icon: Lock },
  { title: "Workplace safety", summary: "Fire safety, first aid and safe working habits.", meta: "6 modules · 55 min", langs: "DE", tile: "bg-success-tint text-success", icon: Heart },
  { title: "AI at work", summary: "Write good prompts, protect customer data and check AI output.", meta: "4 modules · 30 min", langs: "DE EN", tile: "bg-primary-tint text-primary", icon: Sparkles },
  { title: "GDPR for support teams", summary: "Handle data requests and customer records the right way.", meta: "3 modules · 20 min", langs: "DE EN", tile: "bg-warning-tint text-warning", icon: Users, licensed: false },
  { title: "Remote work security", summary: "Keep devices, networks and documents safe away from the office.", meta: "4 modules · 35 min", langs: "EN", tile: "bg-destructive-tint text-destructive", icon: Lock, licensed: false },
];
const dropdown = "flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-[13px] text-muted-foreground";

export function CatalogScreen({ label, className }: { label: string; className?: string }) {
  return (
    <Screen label={label} width={1200} height={1120} className={className}>
      <div className="h-full overflow-y-auto bg-background [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex flex-col gap-7 p-8">
        <TopBar now={NOW} className="mk-rise" />
        <div className="mk-rise flex items-end gap-3" style={d(1)}>
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[38px] leading-tight font-semibold tracking-tight text-foreground">Course catalog</h1>
            <p className="text-[15px] text-muted-foreground">Ready-made courses, reviewed for German and EU workplaces. License once, assign to anyone.</p>
          </div>
          <span className="flex-1" />
          <span className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2.25 text-[13px] font-medium text-foreground">
            <Check className="size-4" aria-hidden /> 7 courses licensed
          </span>
        </div>
        <div className="mk-rise flex items-center gap-2" style={d(2)}>
          {CATEGORIES.map((c, i) => (
            <span key={c} className={cn("rounded-full border px-3.5 py-2 text-[13px] font-medium", i === 0 ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground")}>
              {c}
            </span>
          ))}
          <span className="flex-1" />
          <span className={dropdown}>Language <b className="font-medium text-foreground">DE + EN</b></span>
          <span className={dropdown}>Length <b className="font-medium text-foreground">Any</b></span>
        </div>
        <section className="mk-rise relative flex items-center gap-8 overflow-hidden rounded-3xl p-9 text-white" style={{ backgroundImage: "linear-gradient(158deg, #6860ee 0%, #302aa0 71%)", ...d(3) }}>
          <span aria-hidden className="absolute -top-37.5 left-195 size-105 rounded-full bg-white/8" />
          <div className="relative flex min-w-0 flex-1 flex-col items-start gap-3.5">
            <span className="flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1.25 text-xs font-medium">
              <Sparkles className="size-3.25" aria-hidden /> Most assigned this quarter
            </span>
            <h2 className="text-[32px] leading-tight font-bold tracking-tight">Data protection basics (DSGVO)</h2>
            <p className="max-w-160 text-[15px] leading-5.75 text-white/84">What counts as personal data, which reasons allow you to process it, and what to do when someone asks for their data.</p>
            <div className="flex gap-2.5">
              {["3 modules", "38 min", "German and English"].map((t) => (
                <span key={t} className="rounded-full bg-white/16 px-2.5 py-1 text-xs font-medium">{t}</span>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span className="mk-pop flex w-42 items-center justify-center gap-2 rounded-lg bg-success-tint py-2.25 text-[13px] font-semibold text-success" style={d(2)}>
                <Check className="size-4" aria-hidden /> Licensed
              </span>
              <span className="rounded-lg bg-white/18 px-4.5 py-2.75 text-sm font-semibold">Preview course</span>
            </div>
          </div>
          <div className="relative flex w-85 shrink-0 flex-col gap-3 rounded-2xl bg-card p-5.5 text-foreground">
            <p className="text-[13px] font-semibold">Inside the course</p>
            {[
              ["Basics", "Why it matters and key terms."],
              ["Lawful reasons", "Consent, contract and legal obligation."],
              ["In practice", "A final knowledge check on everyday situations."],
            ].map(([t, s], i) => (
              <div key={t} className="flex items-center gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-tint text-xs font-semibold text-primary">{i + 1}</span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold">{t}</p>
                  <p className="text-xs text-muted-foreground">{s}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <div className="mk-rise flex flex-col gap-0.5" style={d(4)}>
          <h2 className="text-[22px] font-semibold tracking-tight text-foreground">All courses</h2>
          <p className="text-[13px] text-muted-foreground">9 courses · 7 licensed</p>
        </div>
        <div className="grid grid-cols-3 gap-5">
          {COURSES.map((c, i) => (
            <article key={c.title} className="mk-rise flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card" style={d(i + 5)}>
              <div className={cn("flex h-27.5 items-end p-3.5", c.tile)}>
                <c.icon className="size-11" strokeWidth={1.5} aria-hidden />
                <span className="flex-1" />
                <span className={cn("mk-pop rounded-full px-2.5 py-1 text-xs font-medium", c.licensed === false ? "bg-primary-tint text-primary" : "bg-success-tint text-success")} style={d(i + 2)}>{c.licensed === false ? "Included" : "Licensed"}</span>
              </div>
              <div className="flex flex-1 flex-col gap-2.5 p-4.5">
                <h3 className="text-base font-semibold tracking-tight text-foreground">{c.title}</h3>
                <p className="text-xs leading-4.5 text-muted-foreground">{c.summary}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="size-3.5" aria-hidden />
                  {c.meta}
                  <span className="flex-1" />
                  <span className="rounded-full bg-secondary px-2.5 py-1 font-medium">{c.langs}</span>
                </div>
                <div className="mt-auto flex flex-col gap-2 pt-1">
                  {c.licensed === false ? (
                    <div className="flex items-center justify-center gap-2 rounded-lg bg-primary py-2.25 text-[13px] font-medium text-primary-foreground">
                      <Plus className="size-4" aria-hidden /> Add to my courses
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 rounded-lg bg-success-tint py-2.25 text-[13px] font-semibold text-success">
                      <Check className="size-4" aria-hidden /> Licensed
                    </div>
                  )}
                  <span className="text-center text-xs font-medium text-primary">Preview course</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      </div>
    </Screen>
  );
}
