"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";

/** Light/dark switch. Icons are toggled by CSS off the <html> class, so there
    is no hydration mismatch and no flash. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle colour theme"
      className={`rounded-xl border border-border bg-surface p-2.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg ${className}`}
    >
      <Moon className="h-[18px] w-[18px] dark:hidden" aria-hidden="true" />
      <Sun className="hidden h-[18px] w-[18px] dark:block" aria-hidden="true" />
    </button>
  );
}
