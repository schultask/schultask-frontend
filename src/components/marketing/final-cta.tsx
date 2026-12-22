import { Reveal } from "./reveal";
import { d } from "./mockups/mock-ui";
import type { Content, Locale } from "./content";
import { ContactForm } from "./contact-form";
import { Glow } from "./glow";

export function FinalCta({ t, locale }: { t: Content["cta"]; locale: Locale }) {
  return (
    <section id="demo" className="relative isolate overflow-hidden scroll-mt-16 py-12 md:py-24">
      <Glow waves={[{ side: "left", at: 45 }, { side: "right", at: 60 }]} />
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
          <div className="relative mt-3 w-full max-w-[640px] rounded-2xl bg-card p-6 shadow-[0_20px_40px_rgba(23,20,80,0.25)] md:p-8">
            <ContactForm t={t.form} locale={locale} />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
