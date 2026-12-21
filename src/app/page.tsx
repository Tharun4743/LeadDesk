"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LeadDeskLogo } from "@/components/LeadDeskLogo";
import { PhoneInput } from "@/components/PhoneInput";
import {
  CheckCircle2,
  Send,
  ShieldCheck,
  Sparkles,
  Phone,
  Mail,
  Building2,
  Briefcase,
  IndianRupee,
  Globe,
  MessageSquare,
  User,
  Sun,
  Moon,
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
  const [dark, setDark] = useState(false);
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
    <div className="min-h-screen leaddesk-canvas text-zinc-900 dark:text-zinc-100 dark:text-zinc-100">
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex w-full items-center justify-between px-6 py-4">
          <LeadDeskLogo />
          <div className="flex items-center gap-3">
            <Link
              href="/track-enquiry"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <ClipboardList className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Track Enquiry</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                const next = !dark;
                setDark(next);
                document.documentElement.classList.toggle("dark", next);
              }}
              aria-label="Toggle theme"
              className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[960px] px-4 py-12">
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#E8E3F5] bg-white/90 px-3 py-1 text-xs font-semibold text-[#6D28D9] shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-violet-400">
            Let&apos;s Build Together
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#171638] sm:text-4xl dark:text-zinc-100">
            Request a <span className="text-[#6D28D9] dark:text-violet-400">Quote</span> or Consultation
          </h1>
          <p className="mt-2 text-[#77758F] dark:text-zinc-400">
            Tell us about your project. Our team responds within 1 business day.
          </p>
          <div className="mx-auto mt-3 h-1 w-14 rounded-full bg-gradient-to-r from-[#6D28D9] to-[#8B5CF6]" />
        </div>

        {success ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm dark:border-emerald-900/50 dark:bg-zinc-900">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
            <h2 className="mt-4 text-2xl font-semibold">Enquiry Received</h2>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Thank you! Your reference ID is{" "}
              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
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
              className="mt-6 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Submit Another Enquiry
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900"
          >
            {serverError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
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
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
                  <User className="h-4 w-4 text-zinc-400" /> Full Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  placeholder="Enter your full name"
                  className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
                />
                {errors.customer_name && (
                  <p className="mt-1 text-xs text-red-600">{errors.customer_name}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
                  <Mail className="h-4 w-4 text-zinc-400" /> Email Address *
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Enter your business or contact email address"
                  className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
                />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="phone-input" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
                  <Phone className="h-4 w-4 text-zinc-400" /> Phone Number *
                </label>
                <PhoneInput
                  id="phone-input"
                  required
                  value={form.phone}
                  onChange={(phone) => setForm({ ...form, phone })}
                />
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
                  <Building2 className="h-4 w-4 text-zinc-400" /> Company Name
                </label>
                <input
                  type="text"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="Enter your company name (optional)"
                  className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
                  <Briefcase className="h-4 w-4 text-zinc-400" /> Required Service *
                </label>
                <select
                  required
                  value={form.service}
                  onChange={(e) => setForm({ ...form, service: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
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
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
                  <IndianRupee className="h-4 w-4 text-zinc-400" /> Project Budget
                </label>
                <select
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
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
                <label className="flex items-center gap-1.5 text-sm font-medium">
                  <MessageSquare className="h-4 w-4 text-zinc-400" /> Project Details *
                </label>
                <span className="text-xs text-zinc-400">{form.message.length}/3000</span>
              </div>
              <textarea
                required
                rows={4}
                maxLength={3000}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Describe your project requirements, objectives and expected timeline"
                className="min-h-[104px] w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
              />
              {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Submitting..." : "Submit Enquiry"}
            </button>

            <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-xs text-zinc-500 dark:text-zinc-400">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              Your information is secure and will be kept confidential.
            </p>
          </form>
        )}

        <div className="mt-6 flex items-center justify-center gap-3 text-xs text-[#77758F] dark:text-zinc-400">
          <span className="h-px w-12 bg-[#E8E3F5] dark:bg-zinc-800" />
          <span>Your information is secure and will be kept confidential.</span>
          <span className="h-px w-12 bg-[#E8E3F5] dark:bg-zinc-800" />
        </div>

        <div className="mt-4 text-center text-sm text-zinc-600 dark:text-zinc-400">
          Already submitted an enquiry?{" "}
          <Link
            href="/track-enquiry"
            className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Track My Enquiry
          </Link>
        </div>
      </main>
    </div>
  );
}
