"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";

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

export default function EmployeeForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to send reset request. Please try again.");
        return;
      }

      setSuccessMessage(
        data.message || "If an account exists for that email, a reset code has been sent."
      );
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
      {/* Large soft translucent organic pink/lavender background shapes */}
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

      {/* Centered white recovery card */}
      <section
        aria-labelledby="employee-forgot-heading"
        className="ld-hero-fade-up relative z-10 w-full max-w-[440px] rounded-[28px] border border-[#F3E8EE] bg-white px-7 py-9 shadow-[0_24px_64px_-24px_rgba(23,19,33,0.14)] sm:px-10 sm:py-11"
      >
        {/* Branding */}
        <div className="flex justify-center">
          <LeadDeskBrandMark />
        </div>

        {/* Heading & explanatory text */}
        <div className="mt-6 text-center">
          <h1
            id="employee-forgot-heading"
            className="text-3xl font-extrabold tracking-[-0.025em] text-[#171321]"
          >
            Forgot Password?
          </h1>
          <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#555365]">
            Enter your email address and we&apos;ll send you a reset link.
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

        {successMessage ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-7 flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-6 text-center"
          >
            <CheckCircle2 className="h-10 w-10 text-emerald-600" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-emerald-900">
              {successMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                setSuccessMessage("");
                setEmail("");
              }}
              className="mt-4 cursor-pointer text-xs font-semibold text-[#E51D48] hover:underline"
            >
              Send to another email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <div>
              <label htmlFor="employee-forgot-email" className="sr-only">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#8E889F]"
                  aria-hidden="true"
                />
                <input
                  id="employee-forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Enter your email"
                  className="h-12 w-full rounded-xl border border-[#E2DCE8] bg-white pl-10 pr-4 text-sm text-[#171321] placeholder:text-[#9A94AA] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E51D48] text-base font-bold text-white shadow-[0_12px_26px_-10px_rgba(229,29,72,0.55)] transition duration-150 hover:-translate-y-0.5 hover:bg-[#D1163F] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4.5 w-4.5 animate-spin" />}
              <span>{loading ? "Sending..." : "Send Reset Link"}</span>
            </button>
          </form>
        )}

        {/* Back to Employee Login */}
        <div className="mt-6 flex justify-center">
          <Link
            href="/employee/login"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-[#171321] transition hover:text-[#E51D48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Login</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
