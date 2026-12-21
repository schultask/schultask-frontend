import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./section-head";
import { Reveal } from "./reveal";
import { d } from "./mockups/mock-ui";
import type { Content } from "./content";
import { Glow } from "./glow";

function Node({ title, sub, className }: { title: string; sub: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-0.5 rounded-xl border border-border bg-card px-[18px] py-3.5", className)}>
      <span className="text-[15px] font-semibold text-foreground">{title}</span>
      <span className="text-[13px] text-muted-foreground">{sub}</span>
    </div>
  );
}

// Arrows point down (and sit centred) on phones, where the path stacks, and right on desktop.
function Arrow({ className }: { className?: string }) {
  return <ArrowRight className={cn("size-5 shrink-0 rotate-90 self-center md:rotate-0 md:self-auto", className)} aria-hidden />;
}

export function Security({ t }: { t: Content["security"] }) {
  return (
    <section id="security" className="relative isolate overflow-hidden scroll-mt-16 border-y border-border bg-card py-12 md:py-24">
      <Glow corners="tr-bl" />
      <Reveal container className="flex flex-col gap-8 md:gap-14">
        <div className="rv flex flex-col items-start gap-3.5">
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <h2 className="text-[30px] leading-[38px] font-semibold tracking-[-0.6px] text-foreground md:text-[44px] md:leading-[52px] md:tracking-[-0.88px]">
            {t.title}
          </h2>
        </div>
        <div style={d(1)} className="rv flex flex-col items-start gap-3 rounded-2xl border border-border bg-background p-5 md:flex-row md:items-center md:gap-5 md:p-7">
          <Node title={t.browser.title} sub={t.browser.sub} className="w-full md:w-60 md:shrink-0" />
          <Arrow className="text-muted-foreground" />
          <div className="flex w-full flex-1 flex-col items-start gap-3 rounded-2xl border-[1.5px] border-dashed border-primary bg-primary-tint p-4">
            <p className="text-[11px] font-semibold tracking-[1.1px] text-primary">{t.euLabel}</p>
            <div className="flex w-full flex-col items-start gap-3 md:flex-row md:items-center">
              <Node title={t.app.title} sub={t.app.sub} className="w-full md:flex-1" />
              <Arrow className="text-primary" />
              <Node title={t.db.title} sub={t.db.sub} className="w-full md:flex-1" />
            </div>
          </div>
        </div>
        <div className="grid md:grid-cols-2 md:gap-x-14">
          {t.statements.map((s, i) => (
            <div key={s.title} style={d(i + 2)} className="rv flex flex-col gap-2 border-t border-border py-5 md:py-7">
              <h3 className="text-xl font-semibold text-foreground md:text-2xl">{s.title}</h3>
              <p className="text-[15px] leading-[23px] text-muted-foreground md:text-base md:leading-[25px]">
                {s.body}
              </p>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
