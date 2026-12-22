import { MockStage } from "./mock-stage";

// A real app screen drawn at its design size (`width` x `height`, the Figma frame) and shrunk to
// fit whatever column it sits in. The scale is plain CSS: a container-query unit turned into a
// unitless ratio with tan(atan2()), so there is no script and no layout jump before it loads.
export function Screen({
  label,
  width,
  height,
  className,
  children,
}: {
  label: string;
  width: number;
  height: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <MockStage label={label} className={className}>
      <div className="mk-window overflow-hidden rounded-2xl border border-border bg-background/45 backdrop-blur-md shadow-[0_24px_60px_-12px_rgba(51,46,128,0.18)] dark:shadow-none">
        <div className="relative w-full overflow-hidden [container-type:inline-size]" style={{ aspectRatio: `${width} / ${height}` }}>
          <div className="absolute top-0 left-0 origin-top-left text-foreground" style={{ width, height, transform: `scale(tan(atan2(100cqw, ${width}px)))` }}>
            {children}
          </div>
        </div>
      </div>
    </MockStage>
  );
}
