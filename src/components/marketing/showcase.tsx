import Image from "next/image";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chip, Container } from "./section-head";
import type { Content } from "./content";

const SHOTS = [
  { src: "/marketing/admin.webp", imageFirst: false },
  { src: "/marketing/learner.webp", imageFirst: true },
];

// Desktop only: the Figma notes keep screenshots off small screens. Replaced with real captures
// after the build; until then they are the app designs.
export function Showcase({ t }: { t: Content["showcase"] }) {
  return (
    <section id="product" className="hidden scroll-mt-24 py-24 md:block">
      <Container className="flex flex-col gap-24">
        {t.map((row, i) => {
          const shot = SHOTS[i];
          return (
          <div key={row.chip} className={cn("grid items-center gap-14", shot.imageFirst ? "lg:grid-cols-[1fr_440px]" : "lg:grid-cols-[440px_1fr]")}>
            <div className={cn("flex flex-col items-start gap-4", shot.imageFirst && "lg:order-2")}>
              <Chip className="text-sm">{row.chip}</Chip>
              <h3 className="text-4xl leading-11 font-semibold text-foreground">{row.title}</h3>
              <p className="text-lg leading-[26px] text-muted-foreground">{row.body}</p>
              <ul className="mt-2 flex flex-col gap-3.5">
                {row.bullets.map((b) => (
                  <li key={b} className="flex items-center gap-3.5 text-[17px] font-medium text-foreground">
                    <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-success-tint text-success">
                      <Check className="size-3.5" strokeWidth={3} aria-hidden />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
            <Image
              src={shot.src}
              alt={row.alt}
              width={624}
              height={440}
              quality={90}
              sizes="(min-width: 1120px) 624px, 92vw"
              className={cn(
                "h-auto w-full rounded-2xl border border-border shadow-[0_24px_60px_-12px_rgba(51,46,128,0.18)]",
                shot.imageFirst && "lg:order-1",
              )}
            />
          </div>
          );
        })}
      </Container>
    </section>
  );
}
