"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("leaddesk_theme");
    const isDark = saved === "dark" || document.documentElement.classList.contains("dark");
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("leaddesk_theme", next ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle Light/Dark Mode"
      title="Toggle Light/Dark Mode"
      className={`rounded-xl border border-[#E9E2F5] bg-white p-2 text-[#77758F] shadow-sm transition hover:text-[#252044] dark:border-zinc-800 dark:bg-zinc-900 dark:text-amber-400 dark:hover:text-amber-300 ${className}`}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
