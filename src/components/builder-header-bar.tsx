import { cn } from "@/lib/utils";

// Shared chrome for every builder sub-page's top bar (course editor
// breadcrumb, lesson editor breadcrumb, new-course breadcrumb, AI
// generator/authoring back-button bars) — they differ in inner content but
// were all repeating the same "flex h-16 shrink-0 items-center border-b
// border-border px-6" shell. Sticky + a solid background keeps it pinned
// above the scrolling content below it instead of scrolling away with it.
export function BuilderHeaderBar({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "sticky top-0 z-10 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background pr-6 pl-6 lg:pl-12",
        className,
      )}
    >
      {children}
    </div>
  );
}
