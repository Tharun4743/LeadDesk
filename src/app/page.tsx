"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { HeroIllustration } from "@/components/HeroIllustration";
import { PhoneInput } from "@/components/PhoneInput";
import {
  ArrowRight,
  CheckCircle2,
  Send,
  Phone,
  Mail,
  Building2,
  Briefcase,
  IndianRupee,
  MessageSquare,
  User,
  Lock,
  X,
  ClipboardCheck,
  TrendingUp,
  ShieldCheck,
} from "lucide-react";
import {
  BUDGET_OPTIONS,
  ENQUIRY_SOURCES,
  HONEYPOT_FIELD,
  SERVICE_OPTIONS,
} from "@/lib/constants";

function LeadDeskBrandMark() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-2 rounded-lg"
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

export default function PublicEnquiryPage() {
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [learnMoreOpen, setLearnMoreOpen] = useState(false);

  const [form, setForm] = useState({
    customer_name: "",
    email: "",
    phone: "",
    company: "",
    service: "",
    budget: "",
    source: ENQUIRY_SOURCES[0] as string,
    message: "",
    [HONEYPOT_FIELD]: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState<{ leadNumber: string; outcome: string } | null>(null);

  useEffect(() => {
    if (!enquiryOpen && !learnMoreOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setEnquiryOpen(false);
        setLearnMoreOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enquiryOpen, learnMoreOpen]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    setServerError("");

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (data.errors) setErrors(data.errors);
        setServerError(data.error || "Please check your details and try again.");
        return;
      }

      setSuccess({
        leadNumber: data.leadNumber || "LD-NEW",
        outcome: data.outcome || "created",
      });
    } catch {
      setServerError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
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
      {/* Subtle decorative background blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-[-8%] h-[460px] w-[460px] rounded-full bg-[#FFF0F4]/80 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-10%] left-[-6%] h-[360px] w-[360px] rounded-full bg-[#F1EDFF]/70 blur-3xl"
      />

      {/* Navigation bar */}
      <header className="relative z-30 border-b border-[#F3EAF0] bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
          {/* Left: Logo + wordmark */}
          <LeadDeskBrandMark />

          {/* Center: Clean unboxed navigation links */}
          <nav
            aria-label="Primary"
            className="flex items-center gap-6 sm:gap-10"
          >
            <Link
              href="/"
              aria-current="page"
              className="relative py-1 text-sm font-semibold text-[#E51D48] transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:rounded-full after:bg-[#E51D48] sm:text-[15px]"
            >
              Home
            </Link>
            <Link
              href="/track-enquiry"
              className="py-1 text-sm font-medium text-[#171321] transition-colors hover:text-[#E51D48] sm:text-[15px]"
            >
              Track Enquiry
            </Link>
          </nav>

          {/* Right: Prominent red Get Started button */}
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl bg-[#E51D48] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(229,29,72,0.6)] transition duration-150 hover:-translate-y-0.5 hover:bg-[#D1163F] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-2 sm:px-6"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Two-column Hero section */}
      <main className="relative z-10 mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-7xl items-center px-5 py-10 sm:px-8 sm:py-12 lg:px-12 lg:py-8">
        <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-10">
          {/* Left column (~50%) */}
          <div className="ld-hero-fade-up mx-auto flex max-w-xl flex-col items-start text-left lg:mx-0">
            <h1 className="text-5xl font-extrabold leading-[1.06] tracking-[-0.03em] text-[#171321] sm:text-6xl lg:text-[68px]">
              Turn Leads
              <br />
              Into <span className="text-[#E51D48]">Growth</span>
            </h1>

            <p className="mt-6 text-lg font-medium text-[#555365] sm:text-xl">
              Track. Manage. Grow with LeadDesk.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-5 sm:gap-7">
              <button
                type="button"
                onClick={() => {
                  setSuccess(null);
                  setErrors({});
                  setServerError("");
                  setEnquiryOpen(true);
                }}
                className="group inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#E51D48] px-7 py-4 text-base font-bold text-white shadow-[0_14px_30px_-10px_rgba(229,29,72,0.55)] transition duration-150 hover:-translate-y-0.5 hover:bg-[#D1163F] hover:shadow-[0_18px_36px_-10px_rgba(229,29,72,0.65)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-2 sm:px-8"
              >
                <span>Submit Enquiry</span>
                <ArrowRight className="h-5 w-5 transition-transform duration-150 group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={() => setLearnMoreOpen(true)}
                className="cursor-pointer py-2 text-base font-bold text-[#171321] transition-colors hover:text-[#E51D48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48] focus-visible:ring-offset-2 rounded-lg px-2"
              >
                Learn More
              </button>
            </div>
          </div>

          {/* Right column (~50%) */}
          <div className="ld-hero-fade-up flex w-full items-center justify-center lg:justify-end">
            <HeroIllustration />
          </div>
        </div>
      </main>

      {/* Enquiry Form Modal (preserves 100% of existing form fields, validation & API) */}
      {enquiryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171321]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="enquiry-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEnquiryOpen(false);
          }}
        >
          <div className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#F0E8EE] bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setEnquiryOpen(false)}
              aria-label="Close enquiry form"
              className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#555365] transition hover:bg-[#FFF0F4] hover:text-[#E51D48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48]"
            >
              <X className="h-5 w-5" />
            </button>

            {success ? (
              <div className="flex flex-col items-center py-6 text-center">
                <CheckCircle2 className="h-12 w-12 text-emerald-600" />
                <h2
                  id="enquiry-modal-title"
                  className="mt-4 text-2xl font-bold text-[#171321]"
                >
                  Enquiry Received
                </h2>
                <p className="mt-2 text-sm text-[#555365] sm:text-base">
                  Thank you! Your reference ID is{" "}
                  <span className="font-mono font-semibold text-[#171321]">
                    {success.leadNumber}
                  </span>
                  .
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSuccess(null);
                      setForm({
                        ...form,
                        customer_name: "",
                        email: "",
                        phone: "",
                        company: "",
                        message: "",
                      });
                    }}
                    className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[#E51D48] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D1163F]"
                  >
                    Submit Another Enquiry
                  </button>
                  <Link
                    href="/track-enquiry"
                    className="inline-flex items-center justify-center rounded-full border border-[#E5DCE4] bg-white px-6 py-2.5 text-sm font-semibold text-[#171321] transition hover:bg-[#FFF0F4]"
                  >
                    Track Enquiry
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-6 pr-8">
                  <h2
                    id="enquiry-modal-title"
                    className="text-2xl font-bold tracking-tight text-[#171321]"
                  >
                    Submit an <span className="text-[#E51D48]">Enquiry</span>
                  </h2>
                  <p className="mt-1 text-sm text-[#555365]">
                    Tell us about your project. Our team responds within 1 business day.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {serverError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                      {serverError}
                    </div>
                  )}

                  {/* Honeypot */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor={HONEYPOT_FIELD}>Website URL</label>
                    <input
                      id={HONEYPOT_FIELD}
                      name={HONEYPOT_FIELD}
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form[HONEYPOT_FIELD]}
                      onChange={(e) => setForm({ ...form, [HONEYPOT_FIELD]: e.target.value })}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#171321]">
                        <User className="h-4 w-4 text-[#9B8AA0]" /> Full Name *
                      </label>
                      <input
                        required
                        type="text"
                        value={form.customer_name}
                        onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                        placeholder="Enter your full name"
                        className="w-full rounded-xl border border-[#E5DCE4] bg-white px-3.5 py-2.5 text-sm text-[#171321] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                      />
                      {errors.customer_name && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {errors.customer_name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#171321]">
                        <Mail className="h-4 w-4 text-[#9B8AA0]" /> Email Address *
                      </label>
                      <input
                        required
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="Enter your email address"
                        className="w-full rounded-xl border border-[#E5DCE4] bg-white px-3.5 py-2.5 text-sm text-[#171321] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs font-medium text-rose-600">{errors.email}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="phone-input"
                        className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#171321]"
                      >
                        <Phone className="h-4 w-4 text-[#9B8AA0]" /> Phone Number *
                      </label>
                      <PhoneInput
                        id="phone-input"
                        required
                        value={form.phone}
                        onChange={(phone) => setForm({ ...form, phone })}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs font-medium text-rose-600">{errors.phone}</p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#171321]">
                        <Building2 className="h-4 w-4 text-[#9B8AA0]" /> Company Name
                      </label>
                      <input
                        type="text"
                        value={form.company}
                        onChange={(e) => setForm({ ...form, company: e.target.value })}
                        placeholder="Company name (optional)"
                        className="w-full rounded-xl border border-[#E5DCE4] bg-white px-3.5 py-2.5 text-sm text-[#171321] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#171321]">
                        <Briefcase className="h-4 w-4 text-[#9B8AA0]" /> Required Service *
                      </label>
                      <select
                        required
                        value={form.service}
                        onChange={(e) => setForm({ ...form, service: e.target.value })}
                        className="w-full rounded-xl border border-[#E5DCE4] bg-white px-3.5 py-2.5 text-sm text-[#171321] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                      >
                        <option value="">Select the service you require</option>
                        {SERVICE_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#171321]">
                        <IndianRupee className="h-4 w-4 text-[#9B8AA0]" /> Project Budget
                      </label>
                      <select
                        value={form.budget}
                        onChange={(e) => setForm({ ...form, budget: e.target.value })}
                        className="w-full rounded-xl border border-[#E5DCE4] bg-white px-3.5 py-2.5 text-sm text-[#171321] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                      >
                        <option value="">Select estimated budget</option>
                        {BUDGET_OPTIONS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-[#171321]">
                        <MessageSquare className="h-4 w-4 text-[#9B8AA0]" /> Project Details *
                      </label>
                      <span className="text-xs text-[#555365]">{form.message.length}/3000</span>
                    </div>
                    <textarea
                      required
                      rows={4}
                      maxLength={3000}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Describe your project requirements, objectives and expected timeline"
                      className="min-h-[100px] w-full rounded-xl border border-[#E5DCE4] bg-white px-3.5 py-2.5 text-sm text-[#171321] transition focus:border-[#E51D48] focus:outline-none focus:ring-2 focus:ring-[#E51D48]/20"
                    />
                    {errors.message && (
                      <p className="mt-1 text-xs font-medium text-rose-600">{errors.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#E51D48] text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(229,29,72,0.5)] transition hover:bg-[#D1163F] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {submitting ? "Submitting..." : "Submit Enquiry"}
                  </button>

                  <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-xs text-[#555365]">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    Your information is secure and will be kept confidential.
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Learn More Modal */}
      {learnMoreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171321]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="learn-more-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLearnMoreOpen(false);
          }}
        >
          <div className="relative w-full max-w-lg rounded-2xl border border-[#F0E8EE] bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setLearnMoreOpen(false)}
              aria-label="Close"
              className="absolute right-4 top-4 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#555365] transition hover:bg-[#FFF0F4] hover:text-[#E51D48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D48]"
            >
              <X className="h-5 w-5" />
            </button>

            <h2
              id="learn-more-title"
              className="text-2xl font-bold tracking-tight text-[#171321]"
            >
              How <span className="text-[#E51D48]">LeadDesk</span> Works
            </h2>
            <p className="mt-2 text-sm text-[#555365]">
              Submit your enquiry in under a minute and track every update in one place.
            </p>

            <ul className="mt-6 space-y-4">
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#E51D48]">
                  <ClipboardCheck className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#171321]">
                    1. Submit Your Enquiry
                  </h3>
                  <p className="text-sm text-[#555365]">
                    Share your project details and receive an instant reference ID.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1EDFF] text-[#6D28D9]">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#171321]">
                    2. Track Progress Live
                  </h3>
                  <p className="text-sm text-[#555365]">
                    Use Track Enquiry with OTP verification to check your latest status securely.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#E51D48]">
                  <TrendingUp className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#171321]">
                    3. Convert Into Growth
                  </h3>
                  <p className="text-sm text-[#555365]">
                    Our team responds within 1 business day to move your project forward.
                  </p>
                </div>
              </li>
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setLearnMoreOpen(false);
                  setEnquiryOpen(true);
                }}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#E51D48] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#D1163F]"
              >
                Submit Enquiry
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                href="/track-enquiry"
                className="inline-flex items-center justify-center rounded-full border border-[#E5DCE4] px-6 py-2.5 text-sm font-semibold text-[#171321] transition hover:bg-[#FFF0F4]"
              >
                Track Enquiry
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
