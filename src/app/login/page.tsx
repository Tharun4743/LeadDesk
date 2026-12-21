"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";

function LeadDeskBrandMark() {
  return (
    <div className="inline-flex items-center justify-center gap-2.5">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF0F4]"
        aria-hidden="true"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="3" y="14" width="4" height="7" rx="1.2" fill="#E51D48" opacity="0.55" />
          <rect x="9.5" y="10" width="4" height="11" rx="1.2" fill="#E51D48" opacity="0.78" />
          <rect x="16" y="6" width="4" height="15" rx="1.2" fill="#E51D48" />
          <path
            d="M4 11.5L10.5 7.5L14 9.5L20 4"
            stroke="#E51D48"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.5 3.8H20.2V7.5"
            stroke="#E51D48"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="text-xl font-extrabold tracking-tight text-[#171321]">
        LeadDesk
      </span>
    </div>
  );
}

export default function UnifiedLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Redirect already-authenticated users to their authorized workspace
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ok && data.user) {
          router.replace("/admin?tab=overview");
        }
      })
      .catch(() => {});
  }, [router]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }

      // Role is verified strictly server-side; redirect to the authorized workspace
      router.push("/admin?tab=overview");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-4 py-10 text-[#171321] sm:px-6"
      style={{
        backgroundColor: "#FFF6F8",
        backgroundImage:
          "radial-gradient(circle at 18% 22%, #FFE4EC 0%, transparent 45%), radial-gradient(circle at 82% 78%, #F1EDFF 0%, transparent 46%), linear-gradient(180deg, #FFF9FB 0%, #FFF3F7 100%)",
      }}
    >
      {/* Subtle floating organic background shapes */}
      <div
        aria-hidden="true"
        className="ld-hero-float-slow pointer-events-none absolute -left-24 -top-24 h-[380px] w-[380px] rounded-full bg-[#FFD6E2]/55 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="ld-hero-float-1 pointer-events-none absolute -bottom-28 -right-20 h-[420px] w-[420px] rounded-full bg-[#FFE0E9]/65 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="ld-hero-float-2 pointer-events-none absolute right-[12%] top-[14%] h-[220px] w-[220px] rounded-full bg-[#EAE3FF]/60 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[18%] left-[10%] h-[160px] w-[160px] rounded-full bg-[#FFDCE6]/55 blur-xl"
      />

      {/* Centered white authentication card */}
      <section
        aria-labelledby="unified-login-heading"
        className="ld-hero-fade-up relative z-10 w-full max-w-[440px] rounded-[28px] border border-[#F3E8EE] bg-white px-7 py-9 shadow-[0_24px_64px_-24px_rgba(23,19,33,0.14)] sm:px-10 sm:py-11"
      >
        {/* Branding */}
        <div className="flex justify-center">
          <LeadDeskBrandMark />
        </div>

        {/* Heading & subtitle */}
        <div className="mt-6 text-center">
          <h1
            id="unified-login-heading"
            className="text-3xl font-extrabold tracking-[-0.025em] text-[#171321]"
          >
            Welcome to LeadDesk
          </h1>
          <p className="mt-2 text-sm font-medium text-[#555365]">
            Sign in to access your workspace.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-7 space-y-5" noValidate>
          {/* Email Address */}
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-semibold text-[#171321]"
            >
              Email Address
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#8E889F]"
                aria-hidden="true"
              />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Enter your email address"
                className="h-12 w-full rounded-xl border border-[#E2DCE8] bg-white pl-10 pr-4 text-sm text-[#171321] placeholder:text-[#9A94AA] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-semibold text-[#171321]"
            >
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#8E889F]"
                aria-hidden="true"
              />
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Enter your password"
                className="h-12 w-full rounded-xl border border-[#E2DCE8] bg-white pl-10 pr-11 text-sm text-[#171321] placeholder:text-[#9A94AA] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[#8E889F] transition hover:text-[#171321] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48]"
              >
                {showPassword ? (
                  <EyeOff className="h-4.5 w-4.5" />
                ) : (
                  <Eye className="h-4.5 w-4.5" />
                )}
              </button>
            </div>
          </div>

          {/* Remember me & Forgot Password */}
          <div className="flex items-center justify-between gap-3 text-sm">
            <label className="flex cursor-pointer items-center gap-2 text-[#555365] select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[#CFC7DA] accent-[#E51D48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-1"
              />
              <span>Remember me</span>
            </label>

            <Link
              href="/admin/forgot-password"
              className="rounded font-semibold text-[#E51D48] transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48]"
            >
              Forgot Password?
            </Link>
          </div>

          {/* Full-width crimson Sign In button */}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E51D48] text-base font-bold text-white shadow-[0_12px_26px_-10px_rgba(229,29,72,0.55)] transition duration-150 hover:-translate-y-0.5 hover:bg-[#D1163F] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
            <span>{loading ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-center gap-1.5 text-xs font-medium text-[#555365]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
          <span>Secure access for authorized users.</span>
        </div>
      </section>
    </main>
  );
}
