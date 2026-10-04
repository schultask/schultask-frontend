import Image from "next/image";
import { ChoresList } from "./chores-list";
import { Container, Eyebrow } from "./section-head";
import type { Content } from "./content";

// Desktop shows one chore open at a time beside the catalog screenshot (Figma 118:146); only the
// catalog screenshot exists, so it stays for every chore. Phones list all six in full, with no
// screenshot (Figma 118:521). Replace the screenshot with a real capture after the build.
export function Chores({ t }: { t: Content["chores"] }) {
  return (
    <section id="platform" className="scroll-mt-24 py-12 md:py-24">
      <Container className="flex flex-col gap-5 lg:flex-row lg:gap-16">
        <div className="flex flex-col gap-5 md:gap-6 lg:w-[456px] lg:shrink-0">
          <div className="flex flex-col items-start gap-3.5">
            <Eyebrow>{t.eyebrow}</Eyebrow>
            <h2 className="text-[30px] leading-[38px] font-semibold tracking-[-0.6px] text-foreground md:text-[40px] md:leading-12 md:tracking-[-0.8px]">
              {t.title}
            </h2>
          </div>
          <ChoresList items={t.items} />
        </div>
        <Image
          src="/marketing/catalog.webp"
          alt={t.alt}
          width={600}
          height={560}
          quality={90}
          sizes="600px"
          className="hidden h-fit w-[600px] max-w-full rounded-2xl border border-border shadow-[0_24px_60px_-12px_rgba(51,46,128,0.18)] lg:block"
        />
      </Container>
    </section>
  );
}
