import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SectionHead } from "./section-head";
import { Reveal } from "./reveal";
import { d } from "./mockups/mock-ui";
import { DEMO_HREF } from "./constants";
import type { Content } from "./content";
import { Glow } from "./glow";

export function Pricing({ t }: { t: Content["pricing"] }) {
  return (
    <section id="pricing" className="relative isolate overflow-hidden scroll-mt-16 py-12 md:py-24">
      <Glow waves={[{ side: "right", at: 28, palette: "cool" }]} />
      <Reveal container className="flex flex-col items-center gap-10 md:gap-14">
        <SectionHead
          chip={t.chip}
          title={t.title}
          sub={t.sub}
        />
        <div className="grid w-full items-start gap-5 md:grid-cols-3">
          {t.plans.map((plan, i) => (
            <div
              key={plan.name}
              style={d(i + 1)}
              className={cn(
                "rv flex flex-col items-start gap-5 rounded-[20px] bg-card p-8",
                i === 1
                  ? "border-2 border-primary shadow-[0_20px_20px_rgba(51,46,128,0.16)]"
                  : "border border-border",
              )}
            >
              <div className="flex h-[30px] items-center gap-2.5">
                <h3 className="text-xl font-semibold text-foreground">{plan.name}</h3>
                {"badge" in plan && plan.badge && (
                  <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground">
                    {plan.badge}
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{plan.for}</p>
              <p className="flex flex-wrap items-baseline gap-2">
                <span className="text-[44px] leading-tight font-bold text-foreground">{plan.price}</span>
                <span className="text-[13px] text-muted-foreground">{plan.unit}</span>
              </p>
              <Button
                asChild
                size="cta"
                variant={i === 1 ? "default" : "outline"}
                className={cn("w-full", i !== 1 && "bg-transparent shadow-none")}
              >
                <a href={DEMO_HREF}>{plan.cta}</a>
              </Button>
              <hr className="h-px w-full border-0 bg-border" />
              <ul className="flex flex-col gap-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-foreground">
                    <Check className="size-4 shrink-0 text-success" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p style={d(4)} className="rv text-center text-[13px] text-muted-foreground">
          {t.note}
        </p>
      </Reveal>
    </section>
  );
}
