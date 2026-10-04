import * as React from "react";
import { Check, CircleAlert, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FeedbackState } from "@/lib/use-feedback-action";

// Figma "COMPONENTS · Feedback states (lives on the control)": the button
// itself shows idle → loading → success / error, there is no toast. Error
// reads "Failed · Retry" and the same click retries. A disabled button never
// stands alone — `disabledReason` prints why next to it.
//
// The width is reserved for the longest label, so the button does not jump
// when its text changes between states.

export type StateButtonLabels = {
  idle: string;
  loading: string;
  success: string;
  error?: string;
};

const DEFAULT_ERROR = "Failed · Retry";

const SIZE = {
  default: { box: "h-9 px-4 text-sm", icon: "size-4" },
  sm: { box: "px-3 py-1.5 text-[13px]", icon: "size-3.5" },
} as const;

function stateClass(state: FeedbackState, size: keyof typeof SIZE, disabled: boolean) {
  if (disabled) return "bg-secondary text-muted-foreground cursor-not-allowed";
  switch (state) {
    case "loading":
      return size === "sm"
        ? "border border-input bg-secondary text-primary"
        : "bg-secondary text-primary";
    case "success":
      return size === "sm"
        ? "border border-success bg-success-tint text-success"
        : "bg-success text-primary-foreground";
    case "error":
      return "border border-destructive bg-destructive-tint text-destructive";
    default:
      return size === "sm"
        ? "border border-input bg-card text-foreground hover:bg-accent"
        : "bg-primary text-primary-foreground hover:bg-primary/90";
  }
}

export function StateButton({
  state = "idle",
  labels,
  size = "default",
  idleIcon,
  disabledReason,
  disabled = false,
  onClick,
  type = "button",
  className,
}: {
  state?: FeedbackState;
  labels: StateButtonLabels;
  size?: keyof typeof SIZE;
  /** Optional leading icon in the idle state (small actions such as "Copy link"). */
  idleIcon?: React.ReactNode;
  disabledReason?: string;
  disabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  type?: "button" | "submit";
  className?: string;
}) {
  const s = SIZE[size];
  const isDisabled = disabled || Boolean(disabledReason);
  const errorLabel = labels.error ?? DEFAULT_ERROR;

  const gap = size === "sm" ? "gap-1.5" : "gap-2";
  const active: FeedbackState = isDisabled ? "idle" : state;

  const content: Record<FeedbackState, React.ReactNode> = {
    idle: (
      <>
        {idleIcon}
        {labels.idle}
      </>
    ),
    loading: (
      <>
        <LoaderCircle className={cn(s.icon, "animate-spin motion-reduce:animate-none")} strokeWidth={2} aria-hidden />
        {labels.loading}
      </>
    ),
    success: (
      <>
        <Check className={s.icon} strokeWidth={2} aria-hidden />
        {labels.success}
      </>
    ),
    error: (
      <>
        <CircleAlert className={s.icon} strokeWidth={2} aria-hidden />
        {errorLabel}
      </>
    ),
  };

  const button = (
    <button
      type={type}
      // While loading the click is ignored but focus is kept (no `disabled`).
      aria-disabled={isDisabled || state === "loading" || undefined}
      disabled={isDisabled}
      aria-busy={state === "loading" || undefined}
      onClick={(e) => {
        // A submit button in the loading state must not submit the form again.
        if (isDisabled || state === "loading") {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
      className={cn(
        "inline-grid place-items-center rounded-md font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        s.box,
        stateClass(state, size, isDisabled),
        className,
      )}
    >
      {/* All four labels share one grid cell, so the button keeps the widest
          label's width and the text swap causes no layout shift. Only the
          active one is visible. */}
      {(["idle", "loading", "success", "error"] as const).map((k) => (
        <span
          key={k}
          aria-hidden
          className={cn("inline-flex items-center [grid-area:1/1]", gap, k !== active && "invisible")}
        >
          {content[k]}
        </span>
      ))}
      {/* One persistent live region carries the active label, so a screen
          reader announces each state change (a region that appears already
          filled is usually not read out). */}
      <span className="sr-only" aria-live="polite">
        {active === "error" ? errorLabel : labels[active]}
      </span>
    </button>
  );

  if (!disabledReason) return button;

  return (
    <div className="flex flex-col items-start gap-2">
      {button}
      <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <CircleAlert className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
        {disabledReason}
      </p>
    </div>
  );
}
