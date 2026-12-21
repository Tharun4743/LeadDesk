"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EmployeeMyLeads } from "@/components/EmployeeMyLeads";
import { EmployeeFollowUps } from "@/components/EmployeeFollowUps";
import { FollowUpCalendar } from "@/components/FollowUpCalendar";
import { AdminNotifications } from "@/components/AdminNotifications";
import { ProfileSettingsPanel } from "@/components/ProfileSettingsPanel";
import {
  Bell,
  Calendar,
  CalendarClock,
  LayoutDashboard,
  Loader2,
  LogOut,
  User,
  Users,
} from "lucide-react";

type EmployeeTab =
  | "dashboard"
  | "leads"
  | "followups"
  | "calendar"
  | "notifications"
  | "profile";

interface MeUser {
  userId: string;
  name: string;
  email: string;
  role: string;
}

interface LeadRow {
  id: string;
  lead_number: string;
  customer_name: string;
  email: string;
  phone: string;
  service: string;
  status: string;
  created_at: string;
}

interface FollowUpRow {
  id: string;
  lead_id: string;
  lead_number: string;
  customer_name: string;
  scheduled_at: string;
  notes: string;
  status: string;
}

function LeadDeskBrandMark() {
  return (
    <div className="inline-flex items-center gap-2.5">
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FCEEF2]"
        aria-hidden="true"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="3" y="14" width="4" height="7" rx="1.2" fill="#E91E46" opacity="0.55" />
          <rect x="9.5" y="10" width="4" height="11" rx="1.2" fill="#E91E46" opacity="0.78" />
          <rect x="16" y="6" width="4" height="15" rx="1.2" fill="#E91E46" />
          <path
            d="M4 11.5L10.5 7.5L14 9.5L20 4"
            stroke="#E91E46"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.5 3.8H20.2V7.5"
            stroke="#E91E46"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="text-lg font-extrabold tracking-tight text-[#17182A]">
        LeadDesk
      </span>
    </div>
  );
}

const NAV_ITEMS: Array<{
  id: EmployeeTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "dashboard", label: "My Dashboard", icon: LayoutDashboard },
  { id: "leads", label: "My Leads", icon: Users },
  { id: "followups", label: "Follow-ups", icon: CalendarClock },
  { id: "calendar", label: "Calendar", icon: Calendar },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "profile", label: "My Profile", icon: User },
];

function isToday(iso: string): boolean {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export default function EmployeeDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<EmployeeTab>("dashboard");
  const [me, setMe] = useState<MeUser | null>(null);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpRow[]>([]);
  const [notifications, setNotifications] = useState<
    Array<{
      id: string;
      lead_number?: string;
      customer_name?: string;
      channel: string;
      status: string;
      error_message?: string;
      attempts: number;
      sent_at: string;
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const meRes = await fetch("/api/auth/me");
        if (meRes.status === 401) {
          router.replace("/login");
          return;
        }
        const meData = await meRes.json();
        if (!meRes.ok || !meData?.ok) {
          router.replace("/login");
          return;
        }
        if (active) setMe(meData.user);

        const [leadsRes, statsRes] = await Promise.all([
          fetch("/api/leads?page=1&limit=20"),
          fetch("/api/dashboard/stats"),
        ]);

        if (leadsRes.ok) {
          const ld = await leadsRes.json();
          if (active && Array.isArray(ld.leads)) {
            setLeads(ld.leads);
          }
        }
        if (statsRes.ok) {
          const sd = await statsRes.json();
          if (active && Array.isArray(sd.upcomingFollowUps)) {
            setFollowUps(sd.upcomingFollowUps);
          }
          if (active && Array.isArray(sd.recentNotifications)) {
            setNotifications(sd.recentNotifications);
          }
        }
      } catch {
        if (active) setError("Unable to load your dashboard right now.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [router]);

  const convertedCount = useMemo(
    () => leads.filter((l) => (l.status || "").toUpperCase() === "CONVERTED").length,
    [leads]
  );

  const todaysFollowUpsCount = useMemo(
    () => followUps.filter((f) => isToday(f.scheduled_at)).length,
    [followUps]
  );

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#FCFBFE] text-[#737487]">
        <Loader2 className="h-6 w-6 animate-spin text-[#E91E46]" />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh w-full bg-[#FCFBFE] text-[#17182A]">
      {/* Dedicated Employee Sidebar */}
      <aside className="hidden w-[240px] shrink-0 flex-col border-r border-[#ECECF2] bg-white lg:flex">
        <div className="flex h-[72px] items-center px-6">
          <Link href="/employee">
            <LeadDeskBrandMark />
          </Link>
        </div>

        <nav aria-label="Employee navigation" className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#FCEEF2] font-semibold text-[#E91E46]"
                    : "text-[#737487] hover:bg-[#FCFBFE] hover:text-[#17182A]"
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#ECECF2] p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EDE8FA] text-xs font-bold text-[#6D28D9]">
              {(me?.name || "E").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-[#17182A]">
                {me?.name || "Employee"}
              </div>
              <div className="truncate text-xs capitalize text-[#737487]">
                {(me?.role || "employee").replace("_", " ")}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="cursor-pointer rounded-lg p-1.5 text-[#737487] transition hover:bg-[#FCEEF2] hover:text-[#E91E46]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="flex h-16 items-center justify-between border-b border-[#ECECF2] bg-white px-4 lg:hidden">
          <LeadDeskBrandMark />
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#ECECF2] text-[#737487]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-5 sm:p-8">
          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {tab === "leads" ? (
            <EmployeeMyLeads leads={leads} />
          ) : tab === "followups" ? (
            <EmployeeFollowUps followUps={followUps} />
          ) : tab === "calendar" ? (
            <FollowUpCalendar
              followUps={followUps}
              onOpenLead={() => setTab("leads")}
            />
          ) : tab === "notifications" ? (
            <AdminNotifications
              notifications={notifications}
              onMarkAllRead={async () => {
                await fetch("/api/notifications/read-all", { method: "POST" }).catch(() => {});
              }}
            />
          ) : tab === "profile" ? (
            <div className="space-y-6">
              <div>
                <h1 className="text-[26px] font-bold tracking-[-0.025em] text-[#17182A]">
                  My Profile
                </h1>
                <p className="mt-1 text-sm text-[#737487]">
                  Manage your personal information and account settings.
                </p>
              </div>
              <ProfileSettingsPanel />
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="mb-6">
            <h1 className="text-[26px] font-bold tracking-[-0.025em] text-[#17182A]">
              My Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#737487]">
              Welcome back{me?.name ? `, ${me.name}` : ""}! Here&apos;s your work summary.
            </p>
          </div>

          {/* Four KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "My Assigned Leads",
                value: leads.length,
                hint: "Assigned to you",
              },
              {
                label: "Pending Follow-ups",
                value: followUps.length,
                hint: "Require attention",
              },
              {
                label: "Converted Leads",
                value: convertedCount,
                hint: "Your conversions",
              },
              {
                label: "Today's Follow-ups",
                value: todaysFollowUpsCount,
                hint: "Scheduled today",
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-[#ECECF2] bg-white p-5 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.1)]"
              >
                <div className="text-sm font-medium text-[#737487]">
                  {kpi.label}
                </div>
                <div className="mt-2 text-3xl font-bold text-[#17182A]">
                  {kpi.value}
                </div>
                <div className="mt-1 text-xs text-[#737487]">{kpi.hint}</div>
              </div>
            ))}
          </div>

          {/* Two-column lower section */}
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* My Recent Leads */}
            <section className="rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.1)]">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#17182A]">
                  My Recent Leads
                </h2>
                <button
                  type="button"
                  onClick={() => setTab("leads")}
                  className="cursor-pointer text-xs font-semibold text-[#E91E46] hover:underline"
                >
                  View All
                </button>
              </div>

              {leads.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#737487]">
                  No leads assigned to you yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#ECECF2]">
                  {leads.slice(0, 5).map((l) => (
                    <li
                      key={l.id}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[#17182A]">
                          {l.customer_name}
                        </div>
                        <div className="truncate text-xs text-[#737487]">
                          {l.lead_number} • {l.service}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#FCEEF2] px-2.5 py-0.5 text-xs font-semibold text-[#E91E46]">
                        {l.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Upcoming Follow-ups */}
            <section className="rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.1)]">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#17182A]">
                  Upcoming Follow-ups
                </h2>
                <button
                  type="button"
                  onClick={() => setTab("followups")}
                  className="cursor-pointer text-xs font-semibold text-[#E91E46] hover:underline"
                >
                  View All
                </button>
              </div>

              {followUps.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#737487]">
                  No upcoming follow-ups scheduled.
                </p>
              ) : (
                <ul className="divide-y divide-[#ECECF2]">
                  {followUps.slice(0, 5).map((f) => (
                    <li
                      key={f.id}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[#17182A]">
                          {f.customer_name}
                        </div>
                        <div className="truncate text-xs text-[#737487]">
                          {f.notes || "Scheduled follow-up"}
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-medium text-[#737487]">
                        {new Date(f.scheduled_at).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
