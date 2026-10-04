import { BookOpen, Check, ShieldCheck } from "lucide-react";

// Figma "Auth" screens: a 560px brand panel on the left and a centred 400px
// form on the right. The panel is brand art (fixed gradient, white text), so
// it looks the same in light and dark. Below `lg` the panel is dropped and a
// small wordmark sits above the form instead.

const POINTS = [
  { icon: ShieldCheck, text: "Hosted in the EU, GDPR-ready" },
  { icon: Check, text: "Learners see only their own data" },
  { icon: BookOpen, text: "Courses in German and English" },
];

export function AuthLayout({
  pitch = "short",
  children,
}: {
  /** "full" (sign in, invite) adds the company line and the three points. */
  pitch?: "full" | "short";
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-1 bg-background">
      <aside className="hidden w-140 shrink-0 flex-col justify-between bg-[linear-gradient(115deg,var(--brand-from)_0%,var(--brand-to)_71.429%)] p-16 text-white lg:flex">
        <p className="text-[22px] font-bold">Schultask</p>
        <div className="flex flex-col gap-6">
          <h2 className="w-108 text-4xl leading-11 font-bold">Training your team will actually finish.</h2>
          <p className="w-108 text-[15px] leading-6">
            {pitch === "full"
              ? "Short courses, clear deadlines, and proof for auditors. Built for companies of 20 to 500 people."
              : "Short courses, clear deadlines, and proof for auditors."}
          </p>
          {pitch === "full" &&
            POINTS.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <span className="flex rounded-md bg-white/18 p-2">
                  <Icon className="size-4.5" strokeWidth={1.75} aria-hidden />
                </span>
                <p className="text-sm font-medium">{text}</p>
              </div>
            ))}
        </div>
        <p className="text-xs">© 2026 Schultask · Privacy · Imprint</p>
      </aside>
      <section className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
        <p className="text-[22px] font-bold text-foreground lg:hidden">Schultask</p>
        <div className="flex w-full max-w-100 flex-col gap-5">{children}</div>
      </section>
    </main>
  );
}
