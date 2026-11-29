"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/contexts/theme-context";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <>
      {/* Mobile: a compact icon button. Shows a moon in light mode (tap for dark)
          and a sun in dark mode (tap for light). */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 text-white transition-colors active:scale-95 md:hidden"
      >
        {isDark ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      {/* Desktop: the sliding sun/moon switch. Wrapped because .theme-toggle sets
          its own display, which would override a utility class on the label. */}
      <span className="hidden md:inline-flex">
        <label className="theme-toggle" aria-label="Toggle theme">
          <input
            type="checkbox"
            className="theme-toggle-checkbox"
            checked={isDark}
            onChange={toggleTheme}
          />
          <div className="theme-toggle-slot">
            <div className="theme-toggle-sun-wrapper">
              <Sun className="theme-toggle-sun" />
            </div>
            <div className="theme-toggle-button" />
            <div className="theme-toggle-moon-wrapper">
              <Moon className="theme-toggle-moon" />
            </div>
          </div>
        </label>
      </span>
    </>
  );
}
