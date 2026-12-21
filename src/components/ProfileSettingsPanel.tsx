"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LeadDeskLogo } from "@/components/LeadDeskLogo";
import { ArrowLeft, Bell, KeyRound, Link2, Shield, User } from "lucide-react";

type Tab = "profile" | "security" | "notifications" | "integrations";

export function ProfileSettingsPanel() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("profile");
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Record<string, string>>({});
  const [telegram, setTelegram] = useState<{ telegram_username?: string; linked_at?: string } | null>(null);
  const [sessions, setSessions] = useState<Array<{ id: string; created_at: string; is_current: boolean }>>([]);
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});
  const [deepLink, setDeepLink] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, sRes, nRes] = await Promise.all([
        fetch("/api/profile/me"),
        fetch("/api/account/sessions"),
        fetch("/api/notification-preferences"),
      ]);
      if (pRes.status === 401) {
        router.push("/admin/login");
        return;
      }
      const pData = await pRes.json();
      if (pData.ok) {
        setProfile(pData.profile);
        setTelegram(pData.telegram);
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        if (sData.ok) setSessions(sData.sessions);
      }
      if (nRes.ok) {
        const nData = await nRes.json();
        if (nData.ok) setPrefs(nData.preferences);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/profile/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        display_name: profile.display_name || "",
        phone: profile.phone || "",
        city: profile.city || "",
        country: profile.country || "",
        bio: profile.bio || "",
      }),
    });
    const d = await res.json();
    if (d.ok) setMsg("Profile updated.");
    else setErr(d.error || "Failed to update profile.");
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pw),
    });
    const d = await res.json();
    if (d.ok) {
      setMsg("Password updated and other sessions revoked.");
      setPw({ currentPassword: "", newPassword: "" });
      loadAll();
    } else {
      setErr(d.error || "Failed to change password.");
    }
  }

  async function savePrefs() {
    setMsg("");
    const res = await fetch("/api/notification-preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(prefs),
    });
    const d = await res.json();
    if (d.ok) setMsg("Notification preferences saved.");
  }

  async function connectTelegram() {
    const res = await fetch("/api/telegram/link-token", { method: "POST" });
    const d = await res.json();
    if (d.ok) setDeepLink(d.deepLink);
  }

  async function disconnectTelegram() {
    await fetch("/api/telegram/link", { method: "DELETE" });
    setTelegram(null);
    setDeepLink("");
    setMsg("Telegram disconnected.");
  }

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="w-full">
        {msg && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{msg}</div>}
        {err && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{err}</div>}

        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside className="space-y-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-base font-bold text-white">
                  {(profile.name || "U").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h1 className="truncate text-base font-bold">{profile.name}</h1>
                  <p className="truncate text-xs text-zinc-500">{profile.email}</p>
                </div>
              </div>
              <div className="mt-3">
                <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {profile.role}
                </span>
              </div>
            </div>

            <nav className="space-y-1 rounded-2xl border border-zinc-200 bg-white p-2 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              {[
                { id: "profile", label: "My Profile", icon: <User className="h-4 w-4 text-indigo-500" /> },
                { id: "security", label: "Security & Sessions", icon: <Shield className="h-4 w-4 text-emerald-500" /> },
                { id: "notifications", label: "Notifications", icon: <Bell className="h-4 w-4 text-rose-500" /> },
                { id: "integrations", label: "Connected Apps", icon: <Link2 className="h-4 w-4 text-sky-500" /> },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as Tab)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                    tab === t.id
                      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                      : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  }`}
                >
                  {t.icon} {t.label}
                </button>
              ))}
            </nav>
          </aside>

          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-indigo-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Account Role</div>
                <div className="mt-1 font-mono text-sm font-bold uppercase text-indigo-600 dark:text-indigo-400">
                  {profile.role}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-emerald-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Active Sessions</div>
                <div className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {sessions.length} {sessions.length === 1 ? "device" : "devices"}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-sky-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Telegram Alerts</div>
                <div className="mt-1 text-sm font-bold text-sky-600 dark:text-sky-400">
                  {telegram.connected ? "Connected" : "Not connected"}
                </div>
              </div>
            </div>

        {tab === "profile" && (
          <form onSubmit={saveProfile} className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-indigo-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Account Role</div>
                <div className="mt-1 font-mono text-sm font-bold uppercase text-indigo-600 dark:text-indigo-400">
                  {profile.role}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-emerald-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Active Sessions</div>
                <div className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {sessions.length} {sessions.length === 1 ? "device" : "devices"}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-sky-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Telegram Alerts</div>
                <div className="mt-1 text-sm font-bold text-sky-600 dark:text-sky-400">
                  {telegram.connected ? "Connected" : "Not connected"}
                </div>
              </div>
            </div>
                <label className="mb-1 block text-xs font-medium text-zinc-500">Display Name</label>
                <input
                  value={profile.display_name || ""}
                  onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
                  placeholder="Enter display name"
                  className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
                />
              </div>
              <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-indigo-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Account Role</div>
                <div className="mt-1 font-mono text-sm font-bold uppercase text-indigo-600 dark:text-indigo-400">
                  {profile.role}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-emerald-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Active Sessions</div>
                <div className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {sessions.length} {sessions.length === 1 ? "device" : "devices"}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-sky-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Telegram Alerts</div>
                <div className="mt-1 text-sm font-bold text-sky-600 dark:text-sky-400">
                  {telegram.connected ? "Connected" : "Not connected"}
                </div>
              </div>
            </div>
                <label className="mb-1 block text-xs font-medium text-zinc-500">Phone</label>
                <input
                  value={profile.phone || ""}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  placeholder="Enter phone number"
                  className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
                />
              </div>
              <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-indigo-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Account Role</div>
                <div className="mt-1 font-mono text-sm font-bold uppercase text-indigo-600 dark:text-indigo-400">
                  {profile.role}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-emerald-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Active Sessions</div>
                <div className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {sessions.length} {sessions.length === 1 ? "device" : "devices"}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-sky-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Telegram Alerts</div>
                <div className="mt-1 text-sm font-bold text-sky-600 dark:text-sky-400">
                  {telegram.connected ? "Connected" : "Not connected"}
                </div>
              </div>
            </div>
                <label className="mb-1 block text-xs font-medium text-zinc-500">City</label>
                <input
                  value={profile.city || ""}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  placeholder="Enter city"
                  className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
                />
              </div>
              <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-indigo-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Account Role</div>
                <div className="mt-1 font-mono text-sm font-bold uppercase text-indigo-600 dark:text-indigo-400">
                  {profile.role}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-emerald-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Active Sessions</div>
                <div className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {sessions.length} {sessions.length === 1 ? "device" : "devices"}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-sky-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Telegram Alerts</div>
                <div className="mt-1 text-sm font-bold text-sky-600 dark:text-sky-400">
                  {telegram.connected ? "Connected" : "Not connected"}
                </div>
              </div>
            </div>
                <label className="mb-1 block text-xs font-medium text-zinc-500">Country</label>
                <input
                  value={profile.country || ""}
                  onChange={(e) => setProfile({ ...profile, country: e.target.value })}
                  placeholder="Enter country"
                  className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
                />
              </div>
            </div>
            <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-indigo-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Account Role</div>
                <div className="mt-1 font-mono text-sm font-bold uppercase text-indigo-600 dark:text-indigo-400">
                  {profile.role}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-emerald-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Active Sessions</div>
                <div className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {sessions.length} {sessions.length === 1 ? "device" : "devices"}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-sky-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Telegram Alerts</div>
                <div className="mt-1 text-sm font-bold text-sky-600 dark:text-sky-400">
                  {telegram.connected ? "Connected" : "Not connected"}
                </div>
              </div>
            </div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">Bio</label>
              <textarea
                rows={3}
                value={profile.bio || ""}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                placeholder="Write a short bio"
                className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
              />
            </div>
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              Save Profile
            </button>
          </form>
        )}

        {tab === "security" && (
          <div className="space-y-6">
            <form onSubmit={changePassword} className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="flex items-center gap-2 font-semibold"><KeyRound className="h-4 w-4" /> Change Password</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  required
                  type="password"
                  value={pw.currentPassword}
                  onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                  placeholder="Enter your current password"
                  className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
                />
                <input
                  required
                  type="password"
                  minLength={8}
                  value={pw.newPassword}
                  onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                  placeholder="Create a new password"
                  className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
                />
              </div>
              <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                Update Password
              </button>
            </form>

            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-semibold">Active Sessions ({sessions.length})</h2>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/auth/logout-all", { method: "POST" });
                    router.push("/admin/login");
                  }}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Logout All Devices
                </button>
              </div>
              <div className="space-y-2 text-sm">
                {sessions.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border border-zinc-100 px-3 py-2 dark:border-zinc-800">
                    <span>{new Date(s.created_at).toLocaleString()} {s.is_current && "(Current)"}</span>
                    {!s.is_current && (
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/account/sessions?sessionId=${s.id}`, { method: "DELETE" });
                          loadAll();
                        }}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "notifications" && (
          <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            {[
              ["email_enabled", "Email Notifications"],
              ["telegram_enabled", "Telegram Notifications"],
              ["assignment_alerts", "Lead Assignment Alerts"],
              ["task_reminders", "Task Reminders"],
              ["followup_alerts", "Follow-up Alerts"],
              ["deal_updates", "Deal Updates"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between text-sm">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[key])}
                  onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
                />
              </label>
            ))}
            <button type="button" onClick={savePrefs} className="mt-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              Save Preferences
            </button>
          </div>
        )}

        {tab === "integrations" && (
          <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="font-semibold">LeadDesk Connect (Telegram)</h2>
            {telegram ? (
              <div className="mt-3 space-y-3 text-sm">
                <p className="text-emerald-600">Connected as @{telegram.telegram_username || "Telegram User"}</p>
                <button type="button" onClick={disconnectTelegram} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50">
                  Disconnect Telegram
                </button>
              </div>
            ) : (
              <div className="mt-3 space-y-3 text-sm">
                <p className="text-zinc-500">Not connected.</p>
                <button type="button" onClick={connectTelegram} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
                  Connect Telegram
                </button>
                {deepLink && (
                  <p className="text-xs">
                    Open link to complete linking:{" "}
                    <a href={deepLink} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 underline">
                      {deepLink}
                    </a>
                  </p>
                )}
              </div>
            )}
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  );
}
