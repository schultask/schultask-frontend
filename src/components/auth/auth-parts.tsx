import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Small pieces the auth screens share. Sizes follow the Figma "Field", "Input",
// "Note" and link styles: label 12/medium, 44px input with radius 8, hint 11px.

export function AuthTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="text-[28px] leading-tight font-bold text-foreground">{children}</h1>;
}

export function AuthLead({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-[22px] text-muted-foreground">{children}</p>;
}

// Focus and error show as a 2px border: the 1px border plus a 1px inset ring,
// so the field does not change size.
export function AuthField({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: { label: string; hint?: string; error?: string | null } & React.ComponentProps<"input">) {
  const generated = React.useId();
  const inputId = id ?? generated;
  const noteId = `${inputId}-note`;
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={inputId} className="text-xs font-medium text-foreground">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? noteId : undefined}
        className={cn(
          "h-11 w-full rounded-md border bg-background px-3.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground read-only:bg-muted read-only:text-foreground",
          error
            ? "border-destructive ring-1 ring-destructive ring-inset"
            : "border-border focus:border-primary focus:ring-1 focus:ring-primary focus:ring-inset",
          className,
        )}
        {...props}
      />
      {error ? (
        <p id={noteId} role="alert" className="text-[11px] text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={noteId} className="text-[11px] text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function AuthCheckbox({
  label,
  className,
  ...props
}: { label: React.ReactNode } & Omit<React.ComponentProps<"input">, "type">) {
  return (
    <label className={cn("flex items-center gap-2 text-xs text-muted-foreground", className)}>
      <input type="checkbox" className="size-3.5 accent-primary" {...props} />
      {label}
    </label>
  );
}

// Tinted message box: success (link sent) or warning (invite or link expired).
export function AuthNote({
  tone,
  icon,
  children,
}: {
  tone: "success" | "warning";
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      role={tone === "warning" ? "alert" : "status"}
      className={cn(
        "flex items-center gap-2.5 rounded-md p-3.5 text-xs font-medium",
        tone === "success" ? "bg-success-tint text-success" : "bg-warning-tint text-warning",
      )}
    >
      {icon}
      <p>{children}</p>
    </div>
  );
}

// "Back to sign in" and similar: 12px, primary colour.
export function AuthLink({
  href,
  strong = false,
  children,
}: {
  href: string;
  strong?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn("w-fit text-xs text-primary hover:underline", strong ? "font-semibold" : "font-medium")}
    >
      {children}
    </Link>
  );
}

// Text-style button for "Send again in 30 s".
export function AuthLinkButton({
  disabled,
  strong = false,
  onClick,
  children,
}: {
  disabled?: boolean;
  strong?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "w-fit text-xs text-primary hover:underline disabled:cursor-default disabled:text-muted-foreground disabled:no-underline",
        strong ? "font-semibold" : "font-medium",
      )}
    >
      {children}
    </button>
  );
}
