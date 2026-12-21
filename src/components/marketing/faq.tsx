import { ChevronDown } from "lucide-react";
import { SectionHead } from "./section-head";
import { Reveal } from "./reveal";
import { d } from "./mockups/mock-ui";
import type { Content } from "./content";
import { Glow } from "./glow";

// The Figma frame only has the first answer. The other three are written from claims already on
// the page and need the owner's check before launch (see content.ts).
export function Faq({ t }: { t: Content["faq"] }) {
  return (
    <section id="faq" className="relative isolate overflow-hidden scroll-mt-16 border-y border-border bg-card py-12 md:py-24">
      <Glow corners="tr-bl" />
      <Reveal container className="flex flex-col items-center gap-8 md:gap-14">
        <SectionHead chip={t.chip} title={t.title} />
        <div className="w-full max-w-[780px]">
          {t.items.map((item, i) => (
            <details key={item.q} open={i === 0} style={d(i + 1)} className="rv group border-b border-border py-4 md:py-[22px]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold text-foreground md:text-lg [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="mt-2.5 text-sm leading-[22px] text-muted-foreground md:text-[15px] md:leading-6">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
