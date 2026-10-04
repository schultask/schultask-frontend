"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

export const THEME_STORAGE_KEY = "schultask:theme";

// Icon button in the sidebar header (Figma "Theme toggle": 32px, radius 10,
// sun icon). It shows a sun in light mode and a moon in dark mode, and a
// click flips the theme. Reads the class the anti-flash inline script (see
// app/layout.tsx <head>) already applied before paint — this only mirrors
// that into React state, never decides the initial theme itself.
export function ThemeToggle({ className }: { className?: string }) {
  const [isDark, setIsDark] = useState(false);
  // Server-rendered markup can't know the saved theme, so the icon would
  // render in the wrong (default light) state for one frame — hide it until
  // the mount effect has synced real state, instead of flashing.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
    setMounted(true);
  }, []);

  function toggle() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // Private window / storage disabled — toggle still works for this view.
    }
  }

  const Icon = isDark ? Moon : Sun;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggle}
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-[10px] text-foreground transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
        !mounted && "invisible",
        className,
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden />
    </button>
  );
}
