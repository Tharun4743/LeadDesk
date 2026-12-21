"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { TrackIllustration } from "@/components/TrackIllustration";
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  Search,
  Loader2,
  ArrowLeft,
} from "lucide-react";

interface TrackingData {
  enquiry: {
    lead_number: string;
    service: string;
    source: string;
    tracking_status: string;
    outcome: string | null;
    expected_response_date: string | null;
    created_at: string;
    updated_at: string;
  };
  timeline: Array<{
    id: string;
    event_type: string;
    event_title: string;
    customer_description: string;
    created_at: string;
  }>;
  nextAction: {
    action_title: string;
    customer_description: string;
    owner_type: string;
    due_date: string | null;
  } | null;
}

function LeadDeskBrandMark() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-2"
    >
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
    </Link>
  );
}

export default function TrackEnquiryPage() {
  const [step, setStep] = useState<"request" | "verify" | "view">("request");
  const [lookupInput, setLookupInput] = useState("");
  const [leadNumber, setLeadNumber] = useState("");
  const [email, setEmail] = useState("");
  const [needsSecondField, setNeedsSecondField] = useState<"email" | "lead_number" | null>(null);
  const [code, setCode] = useState("");
  const [data, setData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    fetch("/api/tracking/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok) {
          setData(d);
          setStep("view");
        }
      })
      .catch(() => {});
  }, []);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");

    const primary = lookupInput.trim();
    if (!primary && !leadNumber.trim() && !email.trim()) {
      setError("Please enter your registered email address or enquiry ID.");
      return;
    }

    let resolvedLead = leadNumber.trim();
    let resolvedEmail = email.trim();

    if (primary.includes("@")) {
      resolvedEmail = primary;
      setEmail(primary);
    } else if (primary) {
      resolvedLead = primary;
      setLeadNumber(primary);
    }

    setLoading(true);
    try {
      const res = await fetch("/api/tracking/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead_number: resolvedLead || undefined,
          email: resolvedEmail || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) {
        setError(d.error || "No matching enquiry found. Please check your Enquiry ID or email.");
        return;
      }
      setData({
        enquiry: d.enquiry,
        timeline: d.timeline || [],
        nextAction: d.nextAction || null,
      });
      setNeedsSecondField(null);
      setStep("view");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!code.trim()) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/tracking/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead_number: leadNumber.trim(),
          email: email.trim(),
          code: code.trim(),
        }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) {
        setError(d.error || "Invalid or expired verification code.");
        return;
      }
      if (d.enquiry) {
        setData({
          enquiry: d.enquiry,
          timeline: d.timeline ?? [],
          nextAction: d.nextAction ?? null,
        });
        setStep("view");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    await fetch("/api/tracking/status", { method: "DELETE" }).catch(() => {});
    setData(null);
    setLookupInput("");
    setLeadNumber("");
    setEmail("");
    setNeedsSecondField(null);
    setCode("");
    setError("");
    setInfo("");
    setStep("request");
  }

  return (
    <div
      className="relative min-h-dvh w-full overflow-x-hidden text-[#171321]"
      style={{
        backgroundColor: "#FFFFFF",
        backgroundImage:
          "radial-gradient(circle at 82% 28%, #FFF0F4 0%, rgba(255, 240, 244, 0.55) 36%, transparent 64%), radial-gradient(circle at 12% 84%, #F1EDFF 0%, rgba(241, 237, 255, 0.5) 32%, transparent 58%), linear-gradient(180deg, #FFFFFF 0%, #FFF9FB 100%)",
      }}
    >
      {/* Shared Navigation bar — identical to Home (/) */}
      <header className="relative z-30 border-b border-[#F3EAF0] bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
          <LeadDeskBrandMark />

          <nav
            aria-label="Primary"
            className="flex items-center gap-6 sm:gap-10"
          >
            <Link
              href="/"
              className="py-1 text-sm font-medium text-[#171321] transition-colors hover:text-[#E51D48] sm:text-[15px]"
            >
              Home
            </Link>
            <Link
              href="/track-enquiry"
              aria-current="page"
              className="relative py-1 text-sm font-semibold text-[#E51D48] transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:rounded-full after:bg-[#E51D48] sm:text-[15px]"
            >
              Track Enquiry
            </Link>
          </nav>

          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-[#E51D48] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(229,29,72,0.6)] transition duration-150 hover:-translate-y-0.5 hover:bg-[#D1163F] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-2 sm:px-6"
          >
            Get Started
          </Link>
        </div>
      </header>

      <div className="flex min-h-[calc(100dvh-5rem)] w-full items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        {/* Rounded content card */}
        <div className="w-full max-w-6xl overflow-hidden rounded-[28px] border border-[#F0E8F2] bg-white shadow-[0_24px_64px_-32px_rgba(23,19,33,0.14)]">

        {/* Main content area */}
        <main className="px-6 pb-8 pt-10 sm:px-10 sm:pb-10 sm:pt-12 lg:px-14 lg:pt-14">
          {step !== "view" ? (
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
              {/* Left column — lookup section */}
              <div className="ld-hero-fade-up lg:col-span-7">
                <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-[#171321] sm:text-5xl lg:text-[52px] lg:leading-[1.08]">
                  Track Your Enquiry
                </h1>
                <p className="mt-3.5 text-base font-medium text-[#555365] sm:text-lg">
                  Enter your details to check the status
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                  >
                    {error}
                  </div>
                )}

                {info && (
                  <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    {info}
                  </div>
                )}

                {step === "request" ? (
                  <form onSubmit={handleRequestOtp} className="mt-8 space-y-4">
                    {/* Single horizontal search unit */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                      <div className="relative flex-1">
                        <Search
                          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8E889F]"
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          value={lookupInput}
                          onChange={(e) => {
                            setLookupInput(e.target.value);
                            if (error) setError("");
                          }}
                          placeholder="Enter Email or Enquiry ID"
                          aria-label="Enter Email or Enquiry ID"
                          className="h-14 w-full rounded-xl border border-[#E2DCE8] bg-white pl-12 pr-4 text-[15px] text-[#171321] placeholder:text-[#8E889F] shadow-[0_4px_14px_-6px_rgba(23,19,33,0.06)] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex h-14 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E51D48] px-8 text-base font-bold text-white shadow-[0_10px_24px_-8px_rgba(229,29,72,0.5)] transition duration-150 hover:-translate-y-0.5 hover:bg-[#D1163F] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:px-9"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Checking...</span>
                          </>
                        ) : (
                          <span>Track</span>
                        )}
                      </button>
                    </div>

                    {/* Revealed only when needed for the real OTP security check */}
                    {needsSecondField === "email" && (
                      <div className="pt-1">
                        <label
                          htmlFor="verify-email"
                          className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#171321]"
                        >
                          <Mail className="h-4 w-4 text-[#8E889F]" />
                          Registered Email Address
                        </label>
                        <input
                          id="verify-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Enter the email used during submission"
                          className="h-12 w-full rounded-xl border border-[#E2DCE8] bg-white px-4 text-sm text-[#171321] placeholder:text-[#8E889F] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                        />
                      </div>
                    )}

                    {needsSecondField === "lead_number" && (
                      <div className="pt-1">
                        <label
                          htmlFor="verify-lead-id"
                          className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#171321]"
                        >
                          <Search className="h-4 w-4 text-[#8E889F]" />
                          Enquiry Reference ID
                        </label>
                        <input
                          id="verify-lead-id"
                          type="text"
                          required
                          value={leadNumber}
                          onChange={(e) => setLeadNumber(e.target.value)}
                          placeholder="Enter your enquiry ID (e.g. LD-0001)"
                          className="h-12 w-full rounded-xl border border-[#E2DCE8] bg-white px-4 text-sm text-[#171321] placeholder:text-[#8E889F] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                        />
                      </div>
                    )}
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="mt-8 space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                      <div className="relative flex-1">
                        <KeyRound
                          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8E889F]"
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          required
                          value={code}
                          onChange={(e) => {
                            setCode(e.target.value);
                            if (error) setError("");
                          }}
                          placeholder="Enter 6-digit verification code"
                          aria-label="6-digit verification code"
                          className="h-14 w-full rounded-xl border border-[#E2DCE8] bg-white pl-12 pr-4 text-[15px] tracking-widest text-[#171321] placeholder:tracking-normal placeholder:text-[#8E889F] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex h-14 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E51D48] px-8 text-base font-bold text-white shadow-[0_10px_24px_-8px_rgba(229,29,72,0.5)] transition hover:bg-[#D1163F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-2 disabled:opacity-60"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Verifying...</span>
                          </>
                        ) : (
                          <span>Verify</span>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setStep("request");
                        setError("");
                        setInfo("");
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[#555365] transition hover:text-[#E51D48]"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Change details
                    </button>
                  </form>
                )}
              </div>

              {/* Right column — document & magnifying glass illustration */}
              <div className="ld-hero-fade-up flex items-center justify-center lg:col-span-5 lg:justify-end">
                <TrackIllustration />
              </div>
            </div>
          ) : (
            /* Verified enquiry status view */
            data && (
              <div className="mx-auto max-w-3xl space-y-6">
                <div className="rounded-2xl border border-[#ECE6F2] bg-[#FCFBFE] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="font-mono text-xs font-semibold text-[#555365]">
                        {data.enquiry.lead_number}
                      </span>
                      <h1 className="mt-1 text-2xl font-bold text-[#171321]">
                        {data.enquiry.service}
                      </h1>
                      <p className="mt-0.5 text-xs text-[#555365]">
                        Submitted on{" "}
                        {new Date(data.enquiry.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-full bg-[#F1EDFF] px-3.5 py-1 text-sm font-semibold text-[#4C1D95]">
                        {data.enquiry.tracking_status}
                      </span>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="cursor-pointer rounded-xl border border-[#E2DCE8] bg-white px-3.5 py-2 text-xs font-semibold text-[#171321] transition hover:bg-[#FFF0F4] hover:text-[#E51D48]"
                      >
                        Track Another Enquiry
                      </button>
                    </div>
                  </div>
                </div>

                {data.enquiry.outcome && (
                  <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <div className="text-sm font-semibold">
                      Final Outcome: {data.enquiry.outcome}
                    </div>
                  </div>
                )}

                {data.nextAction && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-blue-900">
                      <Clock className="h-4 w-4 text-blue-600" />
                      Next Action: {data.nextAction.action_title}
                    </div>
                    {data.nextAction.customer_description && (
                      <p className="mt-1 text-sm text-blue-800">
                        {data.nextAction.customer_description}
                      </p>
                    )}
                  </div>
                )}

                <div className="rounded-2xl border border-[#ECE6F2] bg-white p-6">
                  <h2 className="mb-4 text-lg font-semibold text-[#171321]">
                    Activity Timeline
                  </h2>
                  {data.timeline.length === 0 ? (
                    <p className="text-sm text-[#555365]">
                      Your enquiry has been received and is queued for review.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {data.timeline.map((ev) => (
                        <div
                          key={ev.id}
                          className="border-l-2 border-[#3B82F6] pl-4"
                        >
                          <div className="font-semibold text-[#171321]">
                            {ev.event_title}
                          </div>
                          {ev.customer_description && (
                            <p className="mt-0.5 text-sm text-[#555365]">
                              {ev.customer_description}
                            </p>
                          )}
                          <div className="mt-1 text-xs text-[#8E889F]">
                            {new Date(ev.created_at).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {/* Bottom horizontal information strip */}
          <div className="mt-10 flex items-center justify-center gap-2.5 rounded-2xl bg-[#F3EFFF] px-5 py-3.5 text-center sm:mt-12">
            <Clock className="h-4 w-4 shrink-0 text-[#3B82F6]" aria-hidden="true" />
            <span className="text-sm font-medium text-[#2A253B]">
              Stay updated on your enquiry status
            </span>
          </div>
        </main>
        </div>
      </div>
    </div>
  );
}
