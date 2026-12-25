"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { playClickSound } from "@/lib/sound";
import { toggleThemeWithTransition } from "@/lib/theme-transition";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  const handleToggle = () => {
    playClickSound();
    toggleThemeWithTransition(
      resolvedTheme === "dark" ? "light" : "dark",
      setTheme
    );
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Toggle theme"
      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-foreground transition-all duration-300 hover:bg-accent active:scale-95"
    >
      <Sun className="hidden h-4 w-4 dark:block" />
      <Moon className="block h-4 w-4 dark:hidden" />
    </button>
  );
}
