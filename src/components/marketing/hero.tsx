import Image from "next/image";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip, Container } from "./section-head";
import { DEMO_HREF } from "./constants";
import type { Content } from "./content";

// Phone-only stand-in for the product shot (Figma 114:172): the notes say small screens get
// the learner card and no screenshots.
function LearnerCardMock({ t }: { t: Content["hero"]["mock"] }) {
  return (
    <div className="flex flex-col gap-3.5 rounded-[20px] bg-[linear-gradient(139deg,var(--brand-from)_0%,var(--brand-to)_71.429%)] p-5 text-white md:hidden">
      <p className="text-[11px] font-semibold tracking-[1.1px] text-white/75">{t.eyebrow}</p>
      <p className="text-[22px] leading-7 font-semibold">{t.title}</p>
      <p className="text-[13px] text-white/80">{t.next}</p>
      <div className="flex items-center gap-2">
        <div className="h-1.5 flex-1 rounded-[3px] bg-white/25">
          <div className="h-full w-[40%] rounded-[3px] bg-white" />
        </div>
        <span className="text-xs font-medium">40%</span>
      </div>
      <span className="flex h-[50px] items-center justify-center rounded-[10px] bg-card text-[15px] font-medium text-primary">
        {t.resume}
      </span>
    </div>
  );
}

export function Hero({ t }: { t: Content["hero"] }) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-[260px] left-1/2 hidden h-[800px] w-[1280px] -translate-x-1/2 bg-[url(/marketing/glow.svg)] bg-no-repeat md:block"
      />
      <Container className="relative flex flex-col items-start gap-5 py-10 md:items-center md:gap-7 md:py-[72px]">
        <Chip>
          <ShieldCheck className="size-3.5" aria-hidden />
          {t.chip}
        </Chip>
        <h1 className="text-[36px] leading-11 font-semibold text-foreground md:max-w-[860px] md:text-center md:text-[60px] md:leading-[68px]">
          {t.title}
        </h1>
        <p className="text-base leading-[25px] text-muted-foreground md:max-w-[700px] md:text-center md:text-[19px] md:leading-[30px]">
          {t.body}
        </p>
        <div className="flex w-full flex-col gap-3.5 md:w-auto md:flex-row">
          <Button asChild size="cta">
            <a href={DEMO_HREF}>
              {t.primary}
              <ArrowRight aria-hidden />
            </a>
          </Button>
          <Button asChild size="cta" variant="outline" className="bg-transparent shadow-none">
            <a href="#product">{t.secondary}</a>
          </Button>
        </div>
        <p className="text-[13px] leading-5 text-muted-foreground md:text-sm">
          {t.note}
        </p>
        <LearnerCardMock t={t.mock} />
        <div className="hidden w-full max-w-[1040px] py-6 md:block">
          {/* Replaced with a real capture after the build (Figma notes). Until then, the app design. */}
          <Image
            src="/marketing/hero.webp"
            alt={t.shotAlt}
            width={1040}
            height={560}
            priority
            quality={90}
            sizes="(min-width: 1120px) 1040px, 92vw"
            className="h-auto w-full rounded-2xl border border-border shadow-[0_24px_60px_-12px_rgba(51,46,128,0.18)]"
          />
        </div>
      </Container>
    </section>
  );
}
