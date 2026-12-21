import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "./reveal";
import { d } from "./mockups/mock-ui";
import { DEMO_HREF } from "./constants";
import type { Content } from "./content";
import { Glow } from "./glow";

export function FinalCta({ t }: { t: Content["cta"] }) {
  return (
    <section id="demo" className="relative isolate overflow-hidden scroll-mt-16 py-12 md:py-24">
      <Glow waves={[{ side: "left", at: 45, palette: "warm" }, { side: "right", at: 60, palette: "cool" }]} />
      <Reveal container>
        <div style={d(0)} className="rv relative mx-auto flex max-w-[1120px] flex-col items-center gap-5 overflow-hidden rounded-[28px] bg-[linear-gradient(160deg,var(--brand-from)_0%,var(--brand-to)_71.429%)] px-6 py-12 text-center md:px-16 md:py-[72px]">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-40 right-0 hidden size-[420px] bg-[url(/marketing/cta-ellipse.svg)] md:block"
          />
          <h2 className="relative text-[28px] leading-9 font-semibold text-white md:text-[38px] md:leading-[46px]">
            {t.title}
          </h2>
          <p className="relative text-base leading-[26px] text-white/85 md:text-[17px] md:leading-[27px]">
            {t.body}
          </p>
          <div className="relative flex w-full flex-col gap-3.5 md:w-auto md:flex-row">
            <Button asChild size="cta" className="bg-card text-primary hover:bg-card/90">
              <a href={DEMO_HREF}>
                {t.primary}
                <ArrowRight aria-hidden />
              </a>
            </Button>
            <Button
              asChild
              size="cta"
              variant="outline"
              className="border-white/50 bg-transparent text-white shadow-none hover:bg-white/10 hover:text-white"
            >
              <a href={DEMO_HREF}>{t.secondary}</a>
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
