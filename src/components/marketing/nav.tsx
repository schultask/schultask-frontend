import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountLink } from "./account-link";
import { DEMO_HREF } from "./constants";
import type { Content, Locale } from "./content";

// Sticky so "Book a demo" stays in reach on a phone (Figma notes, Mobile). The menu is a native
// <details>, so it needs no JavaScript.
export function Nav({ t, locale }: { t: Content["nav"]; locale: Locale }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background">
      <div className="mx-auto flex w-full max-w-[1120px] items-center gap-3 px-5 py-4 md:px-8 md:py-5 xl:px-0">
        <Link href={`/${locale}`} className="text-[22px] font-semibold text-foreground md:text-[26px]">
          Schultask
        </Link>
        <nav className="hidden flex-1 justify-center gap-9 text-[15px] font-medium text-muted-foreground md:flex">
          {t.links.map((l) => (
            <a key={l.href} href={l.href} className="hover:text-foreground">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 md:ml-0">
          <AccountLink signIn={t.signIn} dashboard={t.dashboard} className="hidden text-[15px] font-medium text-foreground md:block" />
          <Button asChild size="cta-sm" className="h-[39px] px-3.5 md:h-[43px] md:px-[22px]">
            <a href={DEMO_HREF}>{t.bookDemo}</a>
          </Button>
          <details className="group relative md:hidden">
            <summary className="flex size-6 cursor-pointer list-none items-center justify-center [&::-webkit-details-marker]:hidden">
              <Menu className="size-6" aria-label={t.menu} />
            </summary>
            <div className="absolute top-full right-0 mt-4 flex w-48 flex-col gap-1 rounded-xl border border-border bg-card p-2 text-[15px] font-medium shadow-lg">
              {t.links.slice(1).map((l) => (
                <a key={l.href} href={l.href} className="rounded-lg px-3 py-2 hover:bg-secondary">
                  {l.label}
                </a>
              ))}
              <AccountLink signIn={t.signIn} dashboard={t.dashboard} className="rounded-lg px-3 py-2 hover:bg-secondary" />
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
