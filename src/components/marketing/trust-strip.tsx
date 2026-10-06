import { Layers, Lock, MapPin, ShieldCheck } from "lucide-react";
import { Reveal } from "./reveal";
import { d } from "./mockups/mock-ui";
import type { Content } from "./content";

const ICONS = [MapPin, ShieldCheck, Layers, Lock];

export function TrustStrip({ t }: { t: Content["trust"] }) {
  return (
    <section className="border-y border-border bg-card py-9">
      <Reveal container className="flex flex-col items-center gap-5">
        <p className="rv text-xs font-semibold tracking-[1.44px] text-muted-foreground">{t.title}</p>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-4 md:flex md:gap-14">
          {t.items.map((label, i) => {
            const Icon = ICONS[i];
            return (
              <li key={label} style={d(i + 1)} className="rv flex items-center gap-2.5 text-[15px] font-medium text-foreground">
                <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                {label}
              </li>
            );
          })}
        </ul>
      </Reveal>
    </section>
  );
}
