"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AmbientBackground } from "@/components/AmbientBackground";
import { LeadDeskLogo } from "@/components/LeadDeskLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowLeft, CheckCircle2, Clock, KeyRound, Mail, Search } from "lucide-react";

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

export default function TrackEnquiryPage() {
  const [step, setStep] = useState<"request" | "verify" | "view">("request");
  const [leadNumber, setLeadNumber] = useState("");
  const [email, setEmail] = useState("");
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
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/tracking/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_number: leadNumber, email }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) {
        setError(d.error || "Could not send verification code.");
        return;
      }
      setInfo(d.message);
      setStep("verify");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/tracking/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_number: leadNumber, email, code }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) {
        setError(d.error || "Invalid or expired code.");
        return;
      }
      if (d.enquiry) {
        setData({ enquiry: d.enquiry, timeline: d.timeline ?? [], nextAction: d.nextAction ?? null });
        setStep("view");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AmbientBackground className="flex flex-col">
      <header className="sticky top-0 z-40 border-b border-[#E9E2F5] bg-white/80 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="ld-page-container flex items-center justify-between py-4">
          <LeadDeskLogo />
          <div className="flex items-center gap-2">
            <Link
              href="/" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E9E2F5] bg-white px-3 py-1.5 text-sm font-medium text-[#252044] shadow-sm transition hover:bg-[#F8F6FF] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              <ArrowLeft className="h-4 w-4 text-[#7C3AED]" /> Submit Enquiry
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex items-center justify-center gap-2 text-xs font-medium text-[#6B6490] dark:text-zinc-400">
          <span className={`rounded-full px-3 py-1 ${step === "request" ? "bg-[#7C3AED] text-white" : "border border-[#E9E2F5] bg-white/90 text-[#6B6490] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"}`}>
            1. Verify
          </span>
          <span>→</span>
          <span className={`rounded-full px-3 py-1 ${step === "verify" ? "bg-[#7C3AED] text-white" : "border border-[#E9E2F5] bg-white/90 text-[#6B6490] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"}`}>
            2. OTP
          </span>
          <span>→</span>
          <span className={`rounded-full px-3 py-1 ${step === "view" ? "bg-[#7C3AED] text-white" : "border border-[#E9E2F5] bg-white/90 text-[#6B6490] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"}`}>
            3. Status
          </span>
        </div>
        {step !== "view" && (
          <div className="ld-card mx-auto w-full max-w-md">
            <h1 className="ld-section-title text-center">Track Your Enquiry</h1>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                <div className="font-semibold">Unable to find your enquiry</div>
                <p className="mt-0.5 text-xs">{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setStep("request");
                  }}
                  className="mt-2 text-xs font-semibold underline"
                >
                  Try Again
                </button>
              </div>
            )}
            {info && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {info}
              </div>
            )}

            {step === "request" ? (
              <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                    <Search className="h-4 w-4 text-zinc-400" /> Reference ID
                  </label>
                  <input
                    required
                    type="text"
                    value={leadNumber}
                    onChange={(e) => setLeadNumber(e.target.value)}
                    placeholder="Enter your enquiry ID (e.g. LD-0001)"
                    className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                    <Mail className="h-4 w-4 text-zinc-400" /> Registered Email Address
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter the email address used during submission"
                    className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {loading ? "Checking..." : "Track My Enquiry"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                    <KeyRound className="h-4 w-4 text-zinc-400" /> 6-Digit Verification Code
                  </label>
                  <input
                    required
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Enter the 6-digit verification code"
                    className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {loading ? "Verifying..." : "Verify & View Status"}
                </button>
              </form>
            )}
          </div>
        )}

        {step === "view" && data && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-xs text-zinc-500">
                    {data.enquiry.lead_number}
                  </span>
                  <h1 className="text-2xl font-bold">{data.enquiry.service}</h1>
                  <p className="text-xs text-zinc-500">
                    Submitted on {new Date(data.enquiry.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-indigo-50 px-3.5 py-1 text-sm font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {data.enquiry.tracking_status}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/tracking/status", { method: "DELETE" }).catch(() => {});
                      setData(null);
                      setLeadNumber("");
                      setEmail("");
                      setCode("");
                      setError("");
                      setInfo("");
                      setStep("request");
                    }}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    Track Another Enquiry
                  </button>
                </div>
              </div>
            </div>

            {data.enquiry.outcome && (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <div>
                  <div className="text-sm font-semibold">Final Outcome: {data.enquiry.outcome}</div>
                </div>
              </div>
            )}

            {data.nextAction && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/30">
                <div className="flex items-center gap-2 text-sm font-semibold text-indigo-900 dark:text-indigo-200">
                  <Clock className="h-4 w-4" /> Next Action: {data.nextAction.action_title}
                </div>
                {data.nextAction.customer_description && (
                  <p className="mt-1 text-sm text-indigo-800 dark:text-indigo-300">
                    {data.nextAction.customer_description}
                  </p>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-4 text-lg font-semibold">Activity Timeline</h2>
              {data.timeline.length === 0 ? (
                <p className="text-sm text-zinc-500">
                  Your enquiry has been received and is queued for review.
                </p>
              ) : (
                <div className="space-y-4">
                  {data.timeline.map((ev) => (
                    <div key={ev.id} className="border-l-2 border-indigo-500 pl-4">
                      <div className="font-medium">{ev.event_title}</div>
                      {ev.customer_description && (
                        <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                          {ev.customer_description}
                        </p>
                      )}
                      <div className="mt-1 text-xs text-zinc-400">
                        {new Date(ev.created_at).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </AmbientBackground>
  );
}
