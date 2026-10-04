import { Container, Eyebrow } from "./section-head";
import type { Content } from "./content";

export function HowItWorks({ t }: { t: Content["how"] }) {
  return (
    <section className="py-12 md:py-24">
      <Container className="flex flex-col gap-7 lg:flex-row lg:gap-[72px]">
        <div className="flex flex-col items-start gap-4 lg:w-[360px] lg:shrink-0">
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <h2 className="text-[30px] leading-[38px] font-semibold tracking-[-0.6px] text-foreground md:text-[44px] md:leading-[52px] md:tracking-[-0.88px]">
            {t.title}
          </h2>
          <p className="text-[15px] leading-[23px] text-muted-foreground md:text-[17px] md:leading-[27px]">
            {t.sub}
          </p>
        </div>
        <ol className="flex flex-1 flex-col border-b border-border">
          {t.steps.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-1.5 border-t border-border py-5 md:flex-row md:gap-8 md:py-9">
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
      </Container>
    </section>
  );
}
