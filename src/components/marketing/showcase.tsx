import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chip, Container } from "./section-head";
import { Reveal } from "./reveal";
import { d } from "./mockups/mock-ui";
import type { Content } from "./content";
import { AdminScreen } from "./mockups/admin-screen";
import { CourseScreen } from "./mockups/course-screen";
import { Glow } from "./glow";

const SHOTS = [
  { Mock: AdminScreen, imageFirst: false },
  { Mock: CourseScreen, imageFirst: true },
];

// Desktop only: the Figma notes keep product visuals off small screens. The visuals are animated
// markup (components/marketing/mockups), so they follow the theme and need no screenshots.
export function Showcase({ t }: { t: Content["showcase"] }) {
  return (
    <section id="product" className="relative isolate overflow-hidden hidden scroll-mt-24 py-24 md:block">
      <Glow waves={[{ side: "right", at: 40, palette: "cool" }]} />
      <Container className="flex flex-col gap-24">
        {t.map((row, i) => {
          const shot = SHOTS[i];
          return (
          <Reveal key={row.chip} className={cn("grid items-center gap-14", shot.imageFirst ? "lg:grid-cols-[1fr_440px]" : "lg:grid-cols-[440px_1fr]")}>
            <div className={cn("flex flex-col items-start gap-4", shot.imageFirst && "lg:order-2")}>
              <div className="rv"><Chip className="text-sm">{row.chip}</Chip></div>
              <h3 style={d(1)} className="rv text-4xl leading-11 font-semibold text-foreground">{row.title}</h3>
              <p style={d(2)} className="rv text-lg leading-[26px] text-muted-foreground">{row.body}</p>
              <ul className="mt-2 flex flex-col gap-3.5">
                {row.bullets.map((b, bi) => (
                  <li key={b} style={d(bi + 3)} className="rv flex items-center gap-3.5 text-[17px] font-medium text-foreground">
                    <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-success-tint text-success">
                      <Check className="size-3.5" strokeWidth={3} aria-hidden />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
            <shot.Mock label={row.alt} className={cn(shot.imageFirst && "lg:order-1")} />
          </Reveal>
          );
        })}
      </Container>
    </section>
  );
}
