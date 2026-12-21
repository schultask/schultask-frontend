import { Eyebrow } from "./section-head";
import { Reveal } from "./reveal";
import { d } from "./mockups/mock-ui";
import type { Content } from "./content";
import { Glow } from "./glow";

export function HowItWorks({ t }: { t: Content["how"] }) {
  return (
    <section className="relative isolate overflow-hidden py-12 md:py-24">
      <Glow waves={[{ side: "left", at: 45, palette: "warm" }]} />
      <Reveal container className="flex flex-col gap-7 lg:flex-row lg:gap-[72px]">
        <div className="flex flex-col items-start gap-4 lg:w-[360px] lg:shrink-0">
          <div className="rv"><Eyebrow>{t.eyebrow}</Eyebrow></div>
          <h2 style={d(1)} className="rv text-[30px] leading-[38px] font-semibold tracking-[-0.6px] text-foreground md:text-[44px] md:leading-[52px] md:tracking-[-0.88px]">
            {t.title}
          </h2>
          <p style={d(2)} className="rv text-[15px] leading-[23px] text-muted-foreground md:text-[17px] md:leading-[27px]">
            {t.sub}
          </p>
        </div>
        <ol className="flex flex-1 flex-col border-b border-border">
          {t.steps.map((s, i) => (
            <li key={s.title} style={d(i + 2)} className="rv flex flex-col gap-1.5 border-t border-border py-5 md:flex-row md:gap-8 md:py-9">
              <span className="text-[44px] leading-12 tracking-[-1.76px] text-foreground md:w-[200px] md:shrink-0 md:text-[96px] md:leading-[100px] md:tracking-[-3.84px]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-1 flex-col gap-2 md:pt-[18px]">
                <h3 className="text-xl font-semibold text-foreground md:text-[26px]">{s.title}</h3>
                <p className="text-[15px] leading-[23px] text-muted-foreground md:text-base md:leading-[25px]">
                  {s.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}
