import { cn } from "@/lib/utils";

export function Chip({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <span
      style={style}
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-primary-tint px-3.5 py-[7px] text-[13px] font-medium text-primary",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SectionHead({
  chip,
  title,
  sub,
}: {
  chip?: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="rv mx-auto flex max-w-[780px] flex-col items-center gap-3.5 text-center">
      {chip && <Chip>{chip}</Chip>}
      <h2 className="text-[28px] leading-9 font-semibold text-foreground md:text-[40px] md:leading-12">{title}</h2>
      {sub && (
        <p className="text-base leading-[26px] text-muted-foreground md:text-[17px] md:leading-[27px]">{sub}</p>
      )}
    </div>
  );
}

// 1120 px content column on desktop (Figma 160 px side margins at 1440), 20 px gutters on phones.
export const CONTAINER = "mx-auto w-full max-w-[1120px] px-5 md:px-8 xl:px-0";
export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn(CONTAINER, className)} {...props} />;
}

// Small uppercase label above the left-aligned section headings (How it works, Chores, Security).
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold tracking-[1.44px] text-primary">{children}</p>;
}
