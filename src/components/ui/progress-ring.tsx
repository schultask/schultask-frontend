import { cn } from "@/lib/utils";

// Circular progress: a full track plus an arc that starts at 12 o'clock. Used for the course hero (150px),
// the module status (40px) and the quiz score ring. Colours come from the classes passed in.
export function ProgressRing({
  value,
  size,
  strokeWidth,
  trackClassName,
  arcClassName,
  className,
  children,
}: {
  value: number; // 0–100
  size: number;
  strokeWidth: number;
  trackClassName?: string;
  arcClassName?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={strokeWidth} className={cn("stroke-border", trackClassName)} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped / 100)}
          className={cn("stroke-primary", arcClassName)}
        />
      </svg>
      {children && <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>}
    </div>
  );
}
