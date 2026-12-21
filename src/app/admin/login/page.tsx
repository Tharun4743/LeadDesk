"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { LeadDeskLogo } from "@/components/LeadDeskLogo";
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowLeft,
  KeyRound,
  Eye,
  EyeOff,
  User,
  Loader2,
} from "lucide-react";

type Mode = "login" | "signup" | "setup" | "forgot" | "verify-otp" | "reset";

export default function AdminLoginPage() {
  const router = useRouter();
  const pathname = usePathname();
  const isEmployeeLogin = pathname?.startsWith("/employee");
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/setup-status")
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.needsSetup) {
          setMode("setup");
        }
      })
      .catch(() => {});
  }, []);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to create account");
        return;
      }
      setInfo(data.message || "Account created! Waiting for admin approval.");
      setMode("login");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to create administrator");
        return;
      }
      setInfo("Super Admin created. Please sign in.");
      setMode("login");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid credentials");
        return;
      }
      router.push("/admin");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not send reset code.");
        return;
      }
      setInfo(data.message || "Reset code sent to your email.");
      setMode("verify-otp");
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
    setInfo("");
    try {
      const res = await fetch("/api/auth/verify-reset-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid or expired reset code.");
        return;
      }
      setInfo("Code verified. Please enter your new password.");
      setMode("reset");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to reset password.");
        return;
      }
      setInfo("Password updated. You can now sign in.");
      setPassword("");
      setCode("");
      setNewPassword("");
      setMode("login");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const title =
    mode === "setup"
      ? "Initial Administrator Setup"
      : mode === "login"
      ? "LeadDesk Admin Sign In"
      : mode === "forgot"
      ? "Forgot Password"
      : "Reset Password";

  return (
    <div className="leaddesk-canvas flex min-h-[100dvh] items-center justify-center px-4 py-8 text-[#171638] dark:text-zinc-100">
      <div className="w-full max-w-md rounded-2xl border border-[#E8E3F5] bg-white p-8 shadow-[0_10px_40px_-15px_rgba(109,40,217,0.14)] dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3">
            <LeadDeskLogo />
          </div>
          {mode !== "login" && (
            <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              {title}
            </h1>
          )}
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            {mode === "login"
              ? "Sign in to manage leads, customers, and deals."
              : mode === "setup"
              ? "Create the initial Super Admin account."
              : mode === "forgot"
              ? "We'll send a 6-digit reset code to your email."
              : "Enter your reset code and choose a new password."}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300"
          >
            {error}
          </div>
        )}
        {info && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-300"
          >
            {info}
          </div>
        )}

        {mode === "setup" && (
          <form onSubmit={handleSetup} className="space-y-4">
            <p className="text-xs text-zinc-500">
              No administrator account exists yet. Create the initial Super Admin account.
            </p>
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                <User className="h-4 w-4 text-zinc-400" /> Full Name
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                <Mail className="h-4 w-4 text-zinc-400" /> Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email address"
                className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                <Lock className="h-4 w-4 text-zinc-400" /> Password (min 8 chars)
              </label>
              <div className="relative">
                <input
                  required
                  minLength={8}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 pr-10 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? "Creating..." : "Create Super Admin"}
            </button>
          </form>
        )}

        {isEmployeeLogin && (mode === "login" || mode === "signup") && (
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => {
                setError("");
                setInfo("");
                setMode("login");
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === "login"
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setError("");
                setInfo("");
                setMode("signup");
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                mode === "signup"
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                <Mail className="h-4 w-4 text-zinc-400" /> Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email address"
                className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                <Lock className="h-4 w-4 text-zinc-400" /> Password
              </label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 pr-10 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-zinc-300"
                />
                Remember me (30 days)
              </label>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setInfo("");
                  setMode("forgot");
                }}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Signing in..." : "Sign In"}
            </button>
            <div className="text-center text-xs text-zinc-500">
              New employee?{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setInfo("");
                  setMode("signup");
                }}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Request an account
              </button>
            </div>
          </form>
        )}

        {mode === "signup" && (
          <form onSubmit={handleSignup} className="space-y-4">
            <p className="text-xs text-zinc-500">
              Create your employee account. An administrator will approve it before you can sign in.
            </p>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Full Name
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Work Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your work email address"
                className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password (min 8 chars)"
                className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Submitting..." : "Sign Up for Approval"}
            </button>
            <div className="text-center text-xs text-zinc-500">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setInfo("");
                  setMode("login");
                }}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}

        {mode === "forgot" && (
          <form onSubmit={handleForgot} className="space-y-4">
            <p className="text-xs text-zinc-500">
              Enter your registered email address. We will send a 6-digit reset code.
            </p>
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                <Mail className="h-4 w-4 text-zinc-400" /> Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email address"
                className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? "Sending code..." : "Send Reset Code"}
            </button>
            <button
              type="button"
              onClick={() => setMode("login")}
              className="w-full text-center text-xs text-zinc-500 hover:underline"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {mode === "verify-otp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <p className="text-xs text-zinc-500">
              Enter the 6-digit code sent to <span className="font-medium text-zinc-700 dark:text-zinc-300">{email}</span>.
            </p>
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                <KeyRound className="h-4 w-4 text-zinc-400" /> 6-Digit Reset Code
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
              {loading ? "Verifying..." : "Verify Code"}
            </button>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={loading}
                onClick={handleForgot}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Resend OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setInfo("");
                  setMode("forgot");
                }}
                className="text-zinc-500 hover:underline"
              >
                Update Email
              </button>
            </div>
          </form>
        )}

        {mode === "reset" && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                <KeyRound className="h-4 w-4 text-zinc-400" /> 6-Digit Reset Code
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
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-sm font-medium">
                <Lock className="h-4 w-4 text-zinc-400" /> New Password (min 8 chars)
              </label>
              <input
                required
                type={showPassword ? "text" : "password"}
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-zinc-700"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? "Updating..." : "Reset Password"}
            </button>
            <button
              type="button"
              onClick={() => setMode("login")}
              className="w-full text-center text-xs text-zinc-500 hover:underline"
            >
              Back to Sign In
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Public Enquiry Form
          </Link>
        </div>
      </div>
    </div>
  );
}
