import { ChoresList } from "./chores-list";
import { Eyebrow } from "./section-head";
import { Reveal } from "./reveal";
import { d } from "./mockups/mock-ui";
import type { Content } from "./content";
import { CatalogScreen } from "./mockups/catalog-screen";
import { Glow } from "./glow";

// Desktop shows one chore open at a time beside the catalog screenshot (Figma 118:146); the
// catalog mockup stays for every chore. Phones list all six in full, with no
// screenshot (Figma 118:521).
export function Chores({ t }: { t: Content["chores"] }) {
  return (
    <section id="platform" className="relative isolate overflow-hidden scroll-mt-24 py-12 md:py-24">
      <Glow waves={[{ side: "left", at: 40, palette: "warm" }]} />
      <Reveal container className="flex flex-col gap-5 lg:flex-row lg:gap-16">
        <div className="flex flex-col gap-5 md:gap-6 lg:w-[456px] lg:shrink-0">
          <div className="flex flex-col items-start gap-3.5">
            <div className="rv"><Eyebrow>{t.eyebrow}</Eyebrow></div>
            <h2 style={d(1)} className="rv text-[30px] leading-[38px] font-semibold tracking-[-0.6px] text-foreground md:text-[40px] md:leading-12 md:tracking-[-0.8px]">
              {t.title}
            </h2>
          </div>
          <ChoresList items={t.items} />
        </div>
        <CatalogScreen label={t.alt} className="hidden h-fit w-[600px] max-w-full lg:block" />
      </Reveal>
    </section>
  );
}
