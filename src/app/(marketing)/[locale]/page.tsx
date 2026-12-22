import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackToTop } from "@/components/marketing/back-to-top";
import { Chores } from "@/components/marketing/chores";
import { CONTENT, LOCALES, isLocale } from "@/components/marketing/content";
import { Faq } from "@/components/marketing/faq";
import { FinalCta } from "@/components/marketing/final-cta";
import { Footer } from "@/components/marketing/footer";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { Nav } from "@/components/marketing/nav";
import { Pricing } from "@/components/marketing/pricing";
import { Security } from "@/components/marketing/security";
import { Showcase } from "@/components/marketing/showcase";
import { TrustStrip } from "@/components/marketing/trust-strip";

type Props = { params: Promise<{ locale: string }> };

// /en and /de are built at build time; any other first segment is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return CONTENT[locale].meta;
}

export default async function LandingPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = CONTENT[locale];

  // The root layout is shared with the app, so the page language is set on this wrapper.
  return (
    <div lang={locale}>
      <Nav t={t.nav} locale={locale} />
      <main data-landing>
        <Hero t={t.hero} />
        <TrustStrip t={t.trust} />
        <HowItWorks t={t.how} />
        <Showcase t={t.showcase} />
        <Chores t={t.chores} />
        <Security t={t.security} />
        <Pricing t={t.pricing} />
        <Faq t={t.faq} />
        <FinalCta t={t.cta} locale={locale} />
      </main>
      <Footer t={t.footer} locale={locale} />
      <BackToTop label={t.backToTop} />
    </div>
  );
}
