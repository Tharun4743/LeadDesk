"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AmbientBackground } from "@/components/AmbientBackground";
import { LeadDeskLogo } from "@/components/LeadDeskLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PhoneInput } from "@/components/PhoneInput";
import {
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
  ClipboardList,
} from "lucide-react";
import {
  BUDGET_OPTIONS,
  ENQUIRY_SOURCES,
  HONEYPOT_FIELD,
  SERVICE_OPTIONS,
} from "@/lib/constants";

export default function PublicEnquiryPage() {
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
    <AmbientBackground>
      <header className="sticky top-0 z-40 border-b border-[#E9E2F5] bg-white/80 backdrop-blur-md dark:border-[#2B2545] dark:bg-[#181528]/80">
        <div className="ld-page-container flex items-center justify-between py-4">
          <LeadDeskLogo />
          <div className="flex items-center gap-3">
            <Link
              href="/track-enquiry" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E9E2F5] bg-white px-3 py-1.5 text-sm font-medium text-[#252044] shadow-sm transition hover:bg-[#F8F6FF] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              <ClipboardList className="h-4 w-4 text-[#7C3AED]" />
              <span>Track Enquiry</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#E9E2F5] bg-white/90 px-3 py-1 text-xs font-semibold text-[#6D28D9] shadow-sm">
            Let&apos;s Build Together
          </div>
          <h1 className="ld-page-title">
            Request a <span className="text-[#7C3AED]">Quote</span> or Consultation
          </h1>
          <p className="ld-body mt-2">
            Tell us about your project. Our team responds within 1 business day.
          </p>
          <div className="mx-auto mt-4 h-1 w-14 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#8B5CF6]" />
        </div>

        {success ? (
          <div className="ld-card items-center text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-600" />
            <h2 className="ld-section-title mt-4">Enquiry Received</h2>
            <p className="ld-body mt-2">
              Thank you! Your reference ID is{" "}
              <span className="font-mono font-semibold text-[#252044]">
                {success.leadNumber}
              </span>
              .
            </p>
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
              className="ld-btn-primary mt-6"
            >
              Submit Another Enquiry
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="ld-card space-y-5">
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

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="ld-label flex items-center gap-1.5">
                  <User className="h-4 w-4 text-[#8E86B3]" /> Full Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  placeholder="Enter your full name"
                  className="ld-input"
                />
                {errors.customer_name && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.customer_name}</p>
                )}
              </div>

              <div>
                <label className="ld-label flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-[#8E86B3]" /> Email Address *
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Enter your business or contact email address"
                  className="ld-input"
                />
                {errors.email && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="phone-input" className="ld-label flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-[#8E86B3]" /> Phone Number *
                </label>
                <PhoneInput
                  id="phone-input"
                  required
                  value={form.phone}
                  onChange={(phone) => setForm({ ...form, phone })}
                />
                {errors.phone && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.phone}</p>}
              </div>

              <div>
                <label className="ld-label flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-[#8E86B3]" /> Company Name
                </label>
                <input
                  type="text"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="Enter your company name (optional)"
                  className="ld-input"
                />
              </div>

              <div>
                <label className="ld-label flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-[#8E86B3]" /> Required Service *
                </label>
                <select
                  required
                  value={form.service}
                  onChange={(e) => setForm({ ...form, service: e.target.value })}
                  className="ld-select"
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
                <label className="ld-label flex items-center gap-1.5">
                  <IndianRupee className="h-4 w-4 text-[#8E86B3]" /> Project Budget
                </label>
                <select
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  className="ld-select"
                >
                  <option value="">Select your estimated project budget</option>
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
                <label className="flex items-center gap-1.5 text-[13px] font-medium text-[#3B345E]">
                  <MessageSquare className="h-4 w-4 text-[#8E86B3]" /> Project Details *
                </label>
                <span className="text-xs text-[#6B6490]">{form.message.length}/3000</span>
              </div>
              <textarea
                required
                rows={4}
                maxLength={3000}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Describe your project requirements, objectives and expected timeline"
                className="ld-textarea min-h-[104px]"
              />
              {errors.message && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.message}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="ld-btn-primary h-12 w-full"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Submitting..." : "Submit Enquiry"}
            </button>

            <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-xs text-[#6B6490]">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              Your information is secure and will be kept confidential.
            </p>
          </form>
        )}

        <div className="mt-6 text-center text-sm text-[#6B6490]">
          Already submitted an enquiry?{" "}
          <Link
            href="/track-enquiry" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E9E2F5] bg-white px-3 py-1.5 text-sm font-medium text-[#252044] shadow-sm transition hover:bg-[#F8F6FF]"
          >
            Track My Enquiry
          </Link>
        </div>
      </main>
    </AmbientBackground>
  );
}
