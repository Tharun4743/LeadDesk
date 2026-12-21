import React from "react";

export function LeadDeskLogo({ showText = true }: { showText?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFF0F3]"
        aria-hidden="true"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="3" y="14" width="4" height="7" rx="1.2" fill="#E91F3D" opacity="0.55" />
          <rect x="9.5" y="10" width="4" height="11" rx="1.2" fill="#E91F3D" opacity="0.78" />
          <rect x="16" y="6" width="4" height="15" rx="1.2" fill="#E91F3D" />
          <path
            d="M4 11.5L10.5 7.5L14 9.5L20 4"
            stroke="#E91F3D"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.5 3.8H20.2V7.5"
            stroke="#E91F3D"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showText && (
        <span className="text-base font-extrabold tracking-tight text-[#171923] dark:text-zinc-100">
          LeadDesk
        </span>
      )}
    </div>
  );
}
