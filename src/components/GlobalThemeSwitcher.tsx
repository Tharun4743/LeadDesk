"use client";

import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

export function GlobalThemeSwitcher() {
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Switch to Light Mode" : "Switch to Dark Mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      data-testid="global-theme-switcher"
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#EEE7EB] bg-[#FFFFFF] text-[#E51D3F] shadow-sm transition-[background-color,color,border-color] duration-[180ms] ease-in-out hover:bg-[#FFF0F3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D3F] focus-visible:ring-offset-2 active:scale-[0.97] motion-reduce:transition-none dark:border-[#39445B] dark:bg-[#20283A] dark:text-[#FF8198] dark:hover:bg-[#402330] dark:focus-visible:ring-[#FF4566]"
    >
      {mounted && isDark ? (
        <Moon className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
      ) : (
        <Sun className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
      )}
    </button>
  );
}

/**
 * Renders the single GlobalThemeSwitcher in a fixed top-right utility slot
 * on routes that do not mount it inline inside their own header.
 */
export function FloatingThemeSwitcher() {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname?.startsWith("/admin/") && pathname === "/admin") {
    return null;
  }
  return (
    <div className="fixed right-4 top-3.5 z-30">
      <GlobalThemeSwitcher />
    </div>
  );
}
