"use client";

import React from "react";

/**
 * Decorative 3D/isometric CRM growth illustration for the Public Enquiry landing page.
 * Pure SVG + CSS composition (non-interactive).
 */
export function HeroIllustration() {
  return (
    <div
      className="relative mx-auto w-full max-w-[560px] select-none"
      aria-hidden="true"
    >
      {/* Large organic pale pink & lavender backdrop blob */}
      <svg
        viewBox="0 0 600 480"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto overflow-visible"
      >
        <defs>
          <radialGradient id="blobPink" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#FFE1EA" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#FFF0F4" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#F1EDFF" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="blobLavender" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F1EDFF" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFE6EE" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="laptopLid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#EAE6F5" />
          </linearGradient>
          <linearGradient id="laptopBase" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5F3FA" />
            <stop offset="60%" stopColor="#DCD6EC" />
            <stop offset="100%" stopColor="#C9C1E0" />
          </linearGradient>
          <linearGradient id="screenBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F7F5FF" />
          </linearGradient>
          <linearGradient id="barBlue" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <linearGradient id="barIndigo" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
          <linearGradient id="barPurple" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
          <linearGradient id="arrowCrimson" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E51D48" />
            <stop offset="100%" stopColor="#FB3B66" />
          </linearGradient>
          <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow
              dx="0"
              dy="18"
              stdDeviation="18"
              floodColor="#4C3575"
              floodOpacity="0.14"
            />
          </filter>
          <filter id="cardShadow" x="-25%" y="-25%" width="150%" height="160%">
            <feDropShadow
              dx="0"
              dy="12"
              stdDeviation="12"
              floodColor="#4C3575"
              floodOpacity="0.12"
            />
          </filter>
        </defs>

        {/* Organic background shapes */}
        <path
          d="M110 245C92 145 162 62 280 54C398 46 498 112 522 222C546 332 478 418 352 430C226 442 128 345 110 245Z"
          fill="url(#blobPink)"
          className="ld-hero-float-slow"
        />
        <ellipse
          cx="225"
          cy="340"
          rx="145"
          ry="82"
          fill="url(#blobLavender)"
          opacity="0.7"
        />

        {/* Subtle decorative floating shapes */}
        <circle cx="96" cy="156" r="7" fill="#F9A8C2" opacity="0.65" className="ld-hero-float-1" />
        <circle cx="512" cy="118" r="10" fill="#D8CEFF" opacity="0.7" className="ld-hero-float-2" />
        <rect
          x="492"
          y="330"
          width="16"
          height="16"
          rx="5"
          transform="rotate(24 492 330)"
          fill="#FFD1E0"
          opacity="0.8"
          className="ld-hero-float-1"
        />
        <circle cx="145" cy="402" r="5" fill="#C4B5FD" opacity="0.75" />

        {/* Ground contact shadow under laptop */}
        <ellipse
          cx="300"
          cy="386"
          rx="178"
          ry="24"
          fill="#3B2D5C"
          opacity="0.1"
        />

        {/* Isometric open laptop */}
        <g filter="url(#softShadow)">
          {/* Laptop lid / bezel */}
          <rect
            x="146"
            y="108"
            width="308"
            height="202"
            rx="16"
            fill="url(#laptopLid)"
            stroke="#DFDAEE"
            strokeWidth="2"
          />
          {/* Inner dark-tinted minimal frame */}
          <rect
            x="159"
            y="121"
            width="282"
            height="176"
            rx="10"
            fill="url(#screenBg)"
            stroke="#EAE6F5"
            strokeWidth="1.5"
          />

          {/* Camera dot */}
          <circle cx="300" cy="114.5" r="2.2" fill="#C4BDD8" />

          {/* Simplified CRM top bar inside screen */}
          <rect x="176" y="136" width="54" height="7" rx="3.5" fill="#E9E4F5" />
          <circle cx="408" cy="139.5" r="3.5" fill="#FDE2E8" />
          <circle cx="420" cy="139.5" r="3.5" fill="#E0E7FF" />
          <line x1="176" y1="152" x2="424" y2="152" stroke="#F0ECF9" strokeWidth="1.5" />

          {/* Subtle horizontal chart gridlines */}
          <line x1="184" y1="182" x2="416" y2="182" stroke="#F1EDF9" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="184" y1="214" x2="416" y2="214" stroke="#F1EDF9" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="184" y1="246" x2="416" y2="246" stroke="#F1EDF9" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="184" y1="274" x2="416" y2="274" stroke="#E5DFF3" strokeWidth="1.5" />

          {/* Ascending vertical blue & purple bars */}
          <rect x="198" y="242" width="24" height="32" rx="6" fill="url(#barBlue)" opacity="0.88" />
          <rect x="234" y="220" width="24" height="54" rx="6" fill="url(#barIndigo)" opacity="0.92" />
          <rect x="270" y="200" width="24" height="74" rx="6" fill="url(#barBlue)" opacity="0.95" />
          <rect x="306" y="178" width="24" height="96" rx="6" fill="url(#barPurple)" opacity="0.95" />
          <rect x="342" y="156" width="24" height="118" rx="6" fill="url(#barIndigo)" />
          <rect x="378" y="138" width="24" height="136" rx="6" fill="url(#barPurple)" />

          {/* Thick crimson-red upward-trending arrow */}
          <path
            d="M188 256 L262 212 L310 226 L422 138"
            stroke="url(#arrowCrimson)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M400 135 L426 135 L421 160"
            stroke="url(#arrowCrimson)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Laptop keyboard base (perspective trapezoid) */}
          <path
            d="M142 310 L458 310 L504 366 C508 371 504 378 498 378 L102 378 C96 378 92 371 96 366 L142 310 Z"
            fill="url(#laptopBase)"
            stroke="#D6CFE8"
            strokeWidth="1.5"
          />
          {/* Front edge thickness */}
          <path
            d="M96 372 L504 372 L502 378 C501 382 497 385 492 385 L108 385 C103 385 99 382 98 378 L96 372 Z"
            fill="#C2B8DA"
          />
          {/* Keyboard recessed area */}
          <path
            d="M164 318 L436 318 L460 349 L140 349 Z"
            fill="#E8E3F4"
            opacity="0.9"
          />
          {/* Keyboard key rows */}
          <line x1="164" y1="326" x2="436" y2="326" stroke="#CFC7E4" strokeWidth="3.5" strokeDasharray="14 6" strokeLinecap="round" />
          <line x1="156" y1="334" x2="444" y2="334" stroke="#CFC7E4" strokeWidth="3.5" strokeDasharray="14 6" strokeLinecap="round" />
          <line x1="148" y1="342" x2="452" y2="342" stroke="#CFC7E4" strokeWidth="3.5" strokeDasharray="18 6" strokeLinecap="round" />
          {/* Trackpad */}
          <rect x="260" y="355" width="80" height="16" rx="5" fill="#F4F1FA" stroke="#D5CEE6" strokeWidth="1" />
        </g>

        {/* Small floating customer profile card (above-left of laptop) */}
        <g className="ld-hero-float-1" filter="url(#cardShadow)">
          <rect x="64" y="182" width="132" height="58" rx="14" fill="#FFFFFF" />
          <circle cx="94" cy="211" r="15" fill="#EEF2FF" />
          {/* Simple blue/purple avatar */}
          <circle cx="94" cy="207" r="5.5" fill="#6366F1" />
          <path
            d="M84.5 220 C85.5 214.5 102.5 214.5 103.5 220"
            fill="#818CF8"
          />
          <rect x="118" y="200" width="58" height="7" rx="3.5" fill="#171321" opacity="0.82" />
          <rect x="118" y="213" width="40" height="6" rx="3" fill="#C4B5FD" />
        </g>

        {/* Larger floating customer profile card (right side of laptop) */}
        <g className="ld-hero-float-2" filter="url(#cardShadow)">
          <rect x="394" y="216" width="158" height="82" rx="16" fill="#FFFFFF" />
          <circle cx="426" cy="252" r="19" fill="#F3E8FF" />
          {/* Simple purple/blue avatar */}
          <circle cx="426" cy="246.5" r="7" fill="#7C3AED" />
          <path
            d="M414 264 C415.5 256.5 436.5 256.5 438 264"
            fill="#A78BFA"
          />
          <rect x="454" y="236" width="76" height="8" rx="4" fill="#171321" opacity="0.85" />
          <rect x="454" y="250" width="52" height="6.5" rx="3.25" fill="#93C5FD" />
          {/* Tiny crimson status pill */}
          <rect x="454" y="264" width="44" height="10" rx="5" fill="#FFE4EA" />
          <circle cx="462" cy="269" r="2.5" fill="#E51D48" />
          <rect x="469" y="267" width="22" height="4" rx="2" fill="#E51D48" opacity="0.7" />
        </g>
      </svg>
    </div>
  );
}
