import React from "react";

export function GradientOrb({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute rounded-full blur-3xl ${className}`}
    />
  );
}

export function FloatingBubble({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute rounded-full border border-white/60 bg-white/35 shadow-[0_8px_32px_rgba(109,40,217,0.08)] backdrop-blur-sm animate-[floatSlow_14s_ease-in-out_infinite] ${className}`}
    />
  );
}

export function FluidGradient({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(139,92,246,0.16),transparent_45%),radial-gradient(circle_at_85%_15%,rgba(167,139,250,0.18),transparent_42%),radial-gradient(circle_at_50%_95%,rgba(109,40,217,0.08),transparent_50%)] ${className}`}
    />
  );
}

export function DecorativeDots({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute h-32 w-32 opacity-35 [background-image:radial-gradient(#A78BFA_1.5px,transparent_1.5px)] [background-size:14px_14px] ${className}`}
    />
  );
}

export function GlassSurface({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-[#E9E2F5] bg-white/90 shadow-[0_10px_35px_-15px_rgba(109,40,217,0.12)] backdrop-blur-md ${className}`}
    >
      {children}
    </div>
  );
}

export function AmbientBackground({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative min-h-[100dvh] overflow-x-hidden bg-[#F8F6FF] text-[#252044] ${className}`}
    >
      <FluidGradient />
      <GradientOrb className="-left-24 -top-24 h-96 w-96 bg-[#EDE5FF]/90" />
      <GradientOrb className="-right-24 top-12 h-80 w-80 bg-[#DDD6FE]/70" />
      <GradientOrb className="bottom-0 left-1/3 h-72 w-72 bg-[#F0EBFF]/80" />
      <FloatingBubble className="left-[8%] top-28 hidden h-16 w-16 md:block" />
      <FloatingBubble className="right-[10%] top-44 hidden h-12 w-12 [animation-delay:3s] md:block" />
      <FloatingBubble className="bottom-20 left-[14%] hidden h-10 w-10 [animation-delay:6s] md:block" />
      <DecorativeDots className="left-6 top-36 hidden lg:block" />
      <DecorativeDots className="bottom-16 right-8 hidden lg:block" />
      <div className="relative z-10 w-full">{children}</div>
    </div>
  );
}
