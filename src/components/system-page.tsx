import { cn } from "@/lib/utils";

// Figma "System · 404 / 500": a centred stack on the page background — gradient icon tile,
// big status code, title, short text, one action. Both pages share this and differ in copy.
export function SystemPage({
  icon,
  code,
  title,
  children,
}: {
  icon: React.ReactNode;
  code: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center gap-5 bg-background px-6 py-16 text-center">
      <span className="flex rounded-[20px] bg-[linear-gradient(127deg,var(--brand-from)_0%,var(--brand-to)_71.429%)] p-5 text-white">
        {icon}
      </span>
      <p className="text-[56px] leading-none font-bold text-primary">{code}</p>
      <h1 className="text-2xl font-bold text-foreground">{title}</h1>
      {children}
    </main>
  );
}

export function SystemText({ children }: { children: React.ReactNode }) {
  return <p className="max-w-110 text-sm leading-[22px] text-muted-foreground">{children}</p>;
}

export const systemButtonClass = cn(
  "inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-[13px] font-medium text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50",
);
