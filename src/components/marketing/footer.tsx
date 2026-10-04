import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chip, Container } from "./section-head";
import { LOCALES, type Content, type Locale } from "./content";

// Links only where a destination exists. Company and Legal pages are "not designed yet" in the
// Figma notes, so those entries stay plain text until the pages exist. "Cookie settings" from the
// frame is left out: the page sets no cookies.
export function Footer({ t, locale }: { t: Content["footer"]; locale: Locale }) {
  return (
    <footer className="border-t border-border bg-card py-12 md:py-16">
      <Container className="flex flex-col gap-10">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between md:gap-20">
          <div className="flex flex-col items-start gap-3.5 md:w-[360px]">
            <p className="text-2xl font-semibold text-foreground">Schultask</p>
            <p className="text-sm leading-[22px] text-muted-foreground">{t.tagline}</p>
            <Chip>
              <ShieldCheck className="size-3.5" aria-hidden />
              {t.hosted}
            </Chip>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:gap-20">
            {t.columns.map((col) => (
              <div key={col.title} className="flex flex-col items-start gap-3">
                <p className="text-[13px] font-semibold text-foreground">{col.title}</p>
                {col.items.map((item) =>
                  "href" in item ? (
                    <a key={item.label} href={item.href} className="text-sm text-muted-foreground hover:text-foreground">
                      {item.label}
                    </a>
                  ) : (
                    <span key={item.label} className="text-sm text-muted-foreground">
                      {item.label}
                    </span>
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-border pt-6 text-[13px]">
          <p className="text-muted-foreground">{t.copyright}</p>
          <nav aria-label={t.languageLabel} className="flex items-center gap-2 font-medium">
            {LOCALES.map((l, i) => (
              <span key={l} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden className="text-muted-foreground">·</span>}
                <Link
                  href={`/${l}`}
                  hrefLang={l}
                  lang={l}
                  aria-current={l === locale ? "true" : undefined}
                  className={cn(l === locale ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                >
                  {l.toUpperCase()}
                </Link>
              </span>
            ))}
          </nav>
        </div>
      </Container>
    </footer>
  );
}
