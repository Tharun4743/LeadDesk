import React from "react";

export function LeadDeskLogo({ showText = true }: { showText?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <img
        src="/logo.jpg"
        alt="LeadDesk Logo"
        width={28}
        height={28}
        className="h-7 w-7 shrink-0 rounded-lg object-cover"
      />
      {showText && (
        <span className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          LeadDesk
        </span>
      )}
    </div>
  );
}
