import { SignedInRedirect } from "@/components/marketing/signed-in-redirect";

// Public landing pages (/en and /de). Deliberately outside the (app) group: no AuthProvider, no app shell, no
// fetches and no third-party scripts, so the page is static and needs no cookie banner.
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SignedInRedirect />
      {children}
    </>
  );
}
