"use client";

import React from "react";

/**
 * Decorative 3D-style document & blue magnifying glass illustration
 * for the Track Enquiry (/track-enquiry) page. Non-interactive.
 */
export function TrackIllustration() {
  return (
    <div
      className="relative mx-auto w-full max-w-[440px] select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 480 380"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-full overflow-visible"
      >
        <defs>
          <radialGradient id="trackBlobPink" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stopColor="#FFE1EA" stopOpacity="0.95" />
            <stop offset="68%" stopColor="#FFF0F4" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#F1EDFF" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="trackBlobLav" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F1EDFF" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFE6EE" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="docGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F8F7FC" />
          </linearGradient>
          <linearGradient id="glassRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="55%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id="glassHandle" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <radialGradient id="glassLens" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#DBEAFE" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.22" />
          </radialGradient>
          <filter id="docShadow" x="-20%" y="-20%" width="145%" height="150%">
            <feDropShadow
              dx="0"
              dy="18"
              stdDeviation="18"
              floodColor="#4C3575"
              floodOpacity="0.12"
            />
          </filter>
          <filter id="magShadow" x="-25%" y="-25%" width="155%" height="160%">
            <feDropShadow
              dx="0"
              dy="16"
              stdDeviation="14"
              floodColor="#1D4ED8"
              floodOpacity="0.24"
            />
          </filter>
        </defs>

        {/* Organic pale pink & lavender background blobs */}
        <path
          d="M66 196C50 112 114 42 222 36C330 30 416 86 432 178C448 270 388 342 276 350C164 358 82 280 66 196Z"
          fill="url(#trackBlobPink)"
          className="ld-hero-float-slow"
        />
        <ellipse
          cx="186"
          cy="282"
          rx="120"
          ry="64"
          fill="url(#trackBlobLav)"
          opacity="0.72"
        />

        {/* Minimal floating decorative shapes */}
        <circle cx="88" cy="112" r="6.5" fill="#F9A8C2" opacity="0.7" className="ld-hero-float-1" />
        <circle cx="408" cy="96" r="8.5" fill="#D8CEFF" opacity="0.78" className="ld-hero-float-2" />
        <rect
          x="392"
          y="272"
          width="14"
          height="14"
          rx="4"
          transform="rotate(20 392 272)"
          fill="#FFD1E0"
          opacity="0.82"
          className="ld-hero-float-1"
        />

        {/* Floating slightly tilted white document card */}
        <g transform="rotate(-7 215 190)" filter="url(#docShadow)">
          <rect
            x="118"
            y="72"
            width="194"
            height="242"
            rx="20"
            fill="url(#docGrad)"
            stroke="#ECE8F5"
            strokeWidth="2"
          />
          {/* Small header badge on document */}
          <rect x="144" y="102" width="46" height="12" rx="6" fill="#FFE4EA" />
          <rect x="144" y="128" width="128" height="10" rx="5" fill="#E6E1F2" />

          {/* Document content lines */}
          <rect x="144" y="158" width="142" height="8" rx="4" fill="#EDEAF6" />
          <rect x="144" y="178" width="120" height="8" rx="4" fill="#EDEAF6" />
          <rect x="144" y="198" width="136" height="8" rx="4" fill="#EDEAF6" />
          <rect x="144" y="218" width="102" height="8" rx="4" fill="#EDEAF6" />

          {/* Small status dots at bottom of document */}
          <rect x="144" y="254" width="64" height="10" rx="5" fill="#DBEAFE" />
          <circle cx="272" cy="259" r="9" fill="#EEF2FF" />
          <circle cx="272" cy="259" r="4" fill="#3B82F6" />
        </g>

        {/* Large blue magnifying glass overlapping the document */}
        <g className="ld-hero-float-2" filter="url(#magShadow)">
          {/* Handle */}
          <rect
            x="312"
            y="224"
            width="28"
            height="86"
            rx="14"
            transform="rotate(-44 312 224)"
            fill="url(#glassHandle)"
          />
          {/* Subtle handle highlight */}
          <rect
            x="320"
            y="232"
            width="6"
            height="60"
            rx="3"
            transform="rotate(-44 320 232)"
            fill="#93C5FD"
            opacity="0.45"
          />

          {/* Metallic connector collar */}
          <rect
            x="301"
            y="211"
            width="30"
            height="16"
            rx="5"
            transform="rotate(-44 301 211)"
            fill="#93C5FD"
          />

          {/* Outer thick blue circular frame */}
          <circle
            cx="266"
            cy="176"
            r="68"
            fill="url(#glassLens)"
            stroke="url(#glassRim)"
            strokeWidth="16"
          />
          {/* Inner glossy ring */}
          <circle
            cx="266"
            cy="176"
            r="59"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.55"
            strokeWidth="2.5"
          />
          {/* Curved lens reflection */}
          <path
            d="M230 156C236 138 254 128 272 130"
            stroke="#FFFFFF"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.72"
          />
          <circle cx="226" cy="170" r="3.5" fill="#FFFFFF" opacity="0.75" />
        </g>
      </svg>
    </div>
  );
}
