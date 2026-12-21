"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LeadDeskLogo } from "@/components/LeadDeskLogo";
import { ProfileSettingsPanel } from "@/components/ProfileSettingsPanel";
import { AdminOverview } from "@/components/AdminOverview";
import { FollowUpCalendar } from "@/components/FollowUpCalendar";
import { AdminAnalytics } from "@/components/AdminAnalytics";
import { AdminNotifications } from "@/components/AdminNotifications";
import { GlobalThemeSwitcher } from "@/components/GlobalThemeSwitcher";
import { escapeCsvSafe } from "@/lib/csv";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  CalendarClock,
  Calendar,
  ChartNoAxesCombined,
  Bell,
  Settings,
  ShieldCheck,
  Search,
  Mail,
  Phone,
  CircleDot,
  Flag,
  UserCheck,
  Archive,
  History,
  LogOut,
  Sun,
  Moon,
  X,
  Plus,
  CheckCircle2,
  Send,
  PanelLeftClose,
  PanelLeftOpen,
  Download,
} from "lucide-react";
import {
  LEAD_PRIORITIES,
  LEAD_STATUSES,
  SERVICE_OPTIONS,
  USER_ROLES,
} from "@/lib/constants";

type NavTab =
  | "overview"
  | "leads"
  | "new"
  | "followups"
  | "calendar"
  | "analytics"
  | "notifications"
  | "settings"
  | "users";

interface LeadRow {
  id: string;
  lead_number: string;
  customer_name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  budget: string;
  message: string;
  source: string;
  status: string;
  priority: string;
  assigned_to: string | null;
  assigned_to_name?: string | null;
  created_at: string;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
}

interface StatsResponse {
  summary: {
    total: number;
    new: number;
    contacted: number;
    qualified: number;
    proposalSent: number;
    negotiation: number;
    converted: number;
    lost: number;
    spam: number;
    conversionRate: number;
  };
  charts: {
    byStatus: Array<{ status: string; count: number }>;
    dailyTrends: Array<{ day: string; count: number }>;
    sourceDistribution: Array<{ source: string; count: number }>;
    serviceDistribution: Array<{ service: string; count: number }>;
  };
  upcomingFollowUps: Array<{
    id: string;
    lead_id: string;
    lead_number: string;
    customer_name: string;
    scheduled_at: string;
    notes: string;
    status: string;
    assigned_to_name?: string;
  }>;
  recentNotifications: Array<{
    id: string;
    lead_number?: string;
    customer_name?: string;
    channel: string;
    status: string;
    error_message?: string;
    attempts: number;
    sent_at: string;
  }>;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTabState] = useState<NavTab>("overview");
  const setTab = useCallback((next: NavTab) => {
    setTabState(next);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/admin?tab=${next}`);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedLeadId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const valid: NavTab[] = ["overview", "leads", "new", "followups", "calendar", "notifications", "analytics", "users", "settings"];
    const syncFromUrl = () => {
      const p = new URLSearchParams(window.location.search).get("tab") as NavTab | null;
      if (p && valid.includes(p)) {
        setTabState(p);
      } else {
        setTabState("overview");
        window.history.replaceState(null, "", "/admin?tab=overview");
      }
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);
  const [dark, setDark] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [me, setMe] = useState<{ userId: string; name: string; email: string; role: string } | null>(
    null
  );
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");

  // Lead details drawer
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [leadDetail, setLeadDetail] = useState<{
    lead: LeadRow;
    activities: Array<{ id: string; activity_type: string; description: string; user_name?: string; created_at: string }>;
    followUps: Array<{ id: string; scheduled_at: string; notes: string; status: string; assigned_to_name?: string }>;
  } | null>(null);

  const [noteText, setNoteText] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpNotes, setFollowUpNotes] = useState("");
  const [testResult, setTestResult] = useState<string>("");

  // New user form
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "sales_executive" });
  const [userMsg, setUserMsg] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("leaddesk_theme");
    if (saved === "dark") setDark(true);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("leaddesk_theme", dark ? "dark" : "light");
  }, [dark]);

  const loadStats = useCallback(async () => {
    const res = await fetch("/api/dashboard/stats");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = await res.json();
    if (data.ok) setStats(data);
  }, [router]);

  const loadLeads = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "15",
      sort,
    });
    if (q) params.set("q", q);
    const effectiveStatus = tab === "new" ? "NEW" : statusFilter;
    if (effectiveStatus) params.set("status", effectiveStatus);
    if (priorityFilter) params.set("priority", priorityFilter);
    if (serviceFilter) params.set("service", serviceFilter);

    const res = await fetch(`/api/leads?${params.toString()}`);
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = await res.json();
    if (data.ok) {
      setLeads(data.leads);
      setTotalPages(data.pagination.totalPages);
    }
  }, [page, sort, q, tab, statusFilter, priorityFilter, serviceFilter, router]);

  const loadUsers = useCallback(async () => {
    const res = await fetch("/api/users");
    if (res.ok) {
      const data = await res.json();
      if (data.ok) setUsers(data.users);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => {
        if (r.status === 401) {
          router.push("/login");
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d?.ok) setMe(d.user);
      });
    loadStats();
    loadUsers();
  }, [router, loadStats, loadUsers]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  async function openLead(id: string) {
    setSelectedLeadId(id);
    const res = await fetch(`/api/leads/${id}`);
    const data = await res.json();
    if (data.ok) {
      setLeadDetail({
        lead: data.lead,
        activities: data.activities,
        followUps: data.followUps,
      });
    }
  }

  async function updateLeadField(id: string, payload: { status?: string; priority?: string; note?: string }) {
    await fetch(`/api/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await openLead(id);
    await loadLeads();
    await loadStats();
  }

  async function assignLead(id: string, userId: string) {
    await fetch(`/api/leads/${id}/assign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: userId || null }),
    });
    await openLead(id);
    await loadLeads();
  }

  async function scheduleFollowUp(id: string) {
    if (!followUpDate) return;
    await fetch(`/api/leads/${id}/follow-ups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduled_at: followUpDate, notes: followUpNotes }),
    });
    setFollowUpDate("");
    setFollowUpNotes("");
    await openLead(id);
    await loadStats();
  }

  async function completeFollowUp(leadId: string, followUpId: string) {
    await fetch(`/api/leads/${leadId}/follow-ups`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followUpId, status: "COMPLETED" }),
    });
    if (selectedLeadId === leadId) await openLead(leadId);
    await loadStats();
  }

  async function archiveLead(id: string) {
    await fetch(`/api/leads/${id}`, { method: "DELETE" });
    setSelectedLeadId(null);
    setLeadDetail(null);
    await loadLeads();
    await loadStats();
  }

  async function handleTestTelegram() {
    setTestResult("Sending...");
    const res = await fetch("/api/notifications/test");
    const data = await res.json();
    setTestResult(data.ok ? "Test notification sent successfully." : `Failed: ${data.error}`);
    await loadStats();
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setUserMsg("");
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    const data = await res.json();
    if (data.ok) {
      setUserMsg("User created.");
      setNewUser({ name: "", email: "", password: "", role: "sales_executive" });
      await loadUsers();
    } else {
      setUserMsg(data.error || "Failed to create user.");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const navGroups: Array<{
    group: string;
    items: Array<{ id: NavTab; label: string; icon: React.ReactNode; roles?: string[] }>;
  }> = [
    {
      group: "Dashboard",
      items: [{ id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" /> }],
    },
    {
      group: "Sales",
      items: [
        { id: "leads", label: "Leads", icon: <Users className="h-4 w-4 shrink-0 text-blue-500 dark:text-blue-400" /> },
      ],
    },
    {
      group: "Productivity",
      items: [
        { id: "calendar", label: "Follow-ups & Calendar", icon: <Calendar className="h-4 w-4 shrink-0 text-violet-500 dark:text-violet-400" /> },
      ],
    },
    {
      group: "Insights",
      items: [{ id: "analytics", label: "Analytics", icon: <ChartNoAxesCombined className="h-4 w-4 shrink-0 text-cyan-500 dark:text-cyan-400" /> }],
    },
    {
      group: "Organization",
      items: [
        {
          id: "users",
          label: "Users & Roles",
          icon: <ShieldCheck className="h-4 w-4 shrink-0 text-fuchsia-500 dark:text-fuchsia-400" />,
          roles: ["admin"],
        },
      ],
    },
    {
      group: "Administration",
      items: [
        {
          id: "settings",
          label: "Settings",
          icon: <Settings className="h-4 w-4 shrink-0" />,
          roles: ["admin"],
        },
      ],
    },
  ];

  const visibleNavGroups = navGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => !item.roles || (me && item.roles.includes(me.role))),
    }))
    .filter((g) => g.items.length > 0);

  const navItems = visibleNavGroups.flatMap((g) => g.items);

  if (!me) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen leaddesk-canvas text-zinc-900 dark:text-zinc-100 dark:text-zinc-100">
      {/* Sidebar */}
      <aside
        className={`hidden flex-col border-r border-[#E9E2F5] bg-white/85 p-3 text-[#252044] backdrop-blur-md transition-all md:flex dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 ${
          sidebarCollapsed ? "w-16" : "w-64"
        }`}
      >
        <div className={`mb-5 flex items-center ${sidebarCollapsed ? "flex-col gap-2" : "justify-between px-2"}`}>
          <LeadDeskLogo showText={!sidebarCollapsed} />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label="Toggle sidebar"
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {visibleNavGroups.map((group) => (
            <div key={group.group}>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.label}
                    onClick={() => {
                      setTab(item.id);
                      setPage(1);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                      tab === item.id
                        ? "bg-[#EDE5FF] text-[#6D28D9] shadow-sm"
                        : "text-[#77738F] hover:bg-[#F8F6FF] hover:text-[#252044]"
                    } ${sidebarCollapsed ? "justify-center" : ""}`}
                  >
                    {item.icon}
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
          {me && !sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setTab("settings")}
              className="mb-3 block w-full rounded-lg px-2 py-1.5 text-left text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <div className="font-medium text-zinc-900 dark:text-zinc-100">{me.name}</div>
              <div>{me.role}</div>
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 ${
              sidebarCollapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile Header */}
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 md:hidden dark:border-zinc-800 dark:bg-zinc-900">
          <LeadDeskLogo />
          <div className="flex items-center gap-2">
            <select
              value={tab}
              onChange={(e) => {
                setTab(e.target.value as NavTab);
                setPage(1);
              }}
              aria-label="Navigate dashboard"
              className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            >
              {navItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setTab("notifications")}
              aria-label="Notifications"
              title="Notifications"
              className={`rounded-lg p-1.5 transition ${
                tab === "notifications"
                  ? "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
                  : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <Bell className="h-4 w-4" />
            </button>
            <GlobalThemeSwitcher />
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto">
          <div className="ld-page-container py-6 sm:py-8">
            {tab === "overview" && (
              <div className="mb-6 hidden items-center justify-between gap-4 md:flex">
              <div className="relative w-full max-w-md">
                <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#77758F]" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                    setTab("leads");
                  }}
                  placeholder="Search leads, emails, or phone..."
                  className="ld-input pl-10 pr-4 shadow-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab("notifications")}
                  aria-label="Notifications"
                  title="Notifications"
                  className="rounded-xl border border-[#E8E3F5] bg-white p-2 text-[#77758F] shadow-sm transition hover:text-[#171638] dark:border-zinc-800 dark:bg-zinc-900 dark:text-amber-400 dark:hover:text-amber-300"
                >
                  <Bell className="h-4 w-4" />
                </button>
                <GlobalThemeSwitcher />
              </div>
            </div>
            )}
        {/* Authenticated Skeleton Loading for stats-dependent tabs */}
        {!stats && (tab === "overview" || tab === "followups" || tab === "calendar" || tab === "analytics" || tab === "notifications") && (
          <div className="space-y-6 animate-pulse">
            <div className="h-8 w-52 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="h-3 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
                  <div className="mt-3 h-7 w-16 rounded bg-zinc-200 dark:bg-zinc-800" />
                </div>
              ))}
            </div>
          </div>
        )}
        {tab === "overview" && stats && (
          <AdminOverview
            totalLeads={stats.summary.total}
            followUpsCount={stats.upcomingFollowUps.length}
            convertedCount={stats.summary.converted}
            dailyTrends={stats.charts.dailyTrends}
            leads={leads}
            upcomingFollowUps={stats.upcomingFollowUps}
            onOpenLead={(leadId) => openLead(leadId)}
            onNavigateTab={(target) => setTab(target)}
          />
        )}

        {/* Leads Table */}
        {(tab === "leads" || tab === "new") && (
          <div className="space-y-5">
            {/* Heading */}
            <div>
              <h1 className="text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#17182A] dark:text-zinc-100">
                {tab === "new" ? "New Leads" : "Leads"}
              </h1>
              <p className="mt-1 text-sm text-[#737487] dark:text-zinc-400">
                Manage and track all your leads
              </p>
            </div>

            {/* Search and Status filter row */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737487]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search leads..."
                  aria-label="Search leads"
                  className="h-11 w-full rounded-lg border border-[#ECECF2] bg-white pl-10 pr-4 text-sm text-[#17182A] placeholder:text-[#737487] transition focus:border-[#E91E46] focus:outline-none focus:ring-2 focus:ring-[#E91E46]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              {tab === "leads" && (
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by status"
                  className="h-11 min-w-[160px] rounded-lg border border-[#ECECF2] bg-white px-3.5 text-sm font-medium text-[#17182A] transition focus:border-[#E91E46] focus:outline-none focus:ring-2 focus:ring-[#E91E46]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value="">All Status</option>
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              )}
            </div>

            {/* Five-column Leads Table */}
            <div className="overflow-x-auto rounded-xl border border-[#ECECF2] bg-white shadow-[0_6px_20px_-14px_rgba(23,24,42,0.1)] dark:border-zinc-800 dark:bg-zinc-900">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[#ECECF2] bg-[#FCFBFE] text-xs font-semibold text-[#737487] dark:border-zinc-800 dark:bg-zinc-900/60">
                  <tr>
                    <th className="px-5 py-3.5">Name</th>
                    <th className="px-5 py-3.5">Email</th>
                    <th className="px-5 py-3.5">Phone</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECF2] dark:divide-zinc-800">
                  {leads.map((l) => {
                    const statusUpper = (l.status || "").toUpperCase();
                    const badgeStyle =
                      statusUpper === "NEW"
                        ? "bg-[#E8EEFF] text-[#2B4FD9]"
                        : statusUpper === "CONTACTED"
                          ? "bg-[#E1F5F0] text-[#1D7A63]"
                          : statusUpper === "CONVERTED"
                            ? "bg-[#EBF7F3] text-[#319477]"
                            : statusUpper === "LOST"
                              ? "bg-[#FCE5EB] text-[#E91E46]"
                              : "bg-[#FFF0D9] text-[#B45309]";

                    return (
                      <tr
                        key={l.id}
                        className="h-[52px] transition hover:bg-[#FCFBFE] dark:hover:bg-zinc-800/40"
                      >
                        <td className="px-5 py-3 font-medium text-[#17182A] dark:text-zinc-100">
                          {l.customer_name}
                        </td>
                        <td className="px-5 py-3 text-[#737487] dark:text-zinc-400">
                          {l.email}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap text-[#737487] dark:text-zinc-400">
                          {l.phone}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeStyle}`}
                          >
                            {l.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openLead(l.id)}
                            className="cursor-pointer rounded-lg border border-[#ECECF2] bg-white px-3 py-1.5 text-xs font-semibold text-[#17182A] transition hover:border-[#E91E46] hover:text-[#E91E46] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {leads.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#737487]">
                        No leads found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between text-xs text-[#737487]">
              <span>
                {leads.length === 0
                  ? "Showing 0 results"
                  : `Showing ${(page - 1) * leads.length + 1}–${(page - 1) * leads.length + leads.length} (Page ${page} of ${totalPages})`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  aria-label="Previous page"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#ECECF2] bg-white text-[#17182A] transition hover:border-[#E91E46] disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  ‹
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Next page"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#ECECF2] bg-white text-[#17182A] transition hover:border-[#E91E46] disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Calendar */}
        {tab === "calendar" && stats && (
          <FollowUpCalendar
            followUps={stats.upcomingFollowUps}
            onOpenLead={(leadId) => openLead(leadId)}
          />
        )}

        {/* Follow-ups list */}
        {tab === "followups" && stats && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="ld-page-title flex items-center gap-2.5">
                <CalendarClock className="h-6 w-6 text-amber-500 dark:text-amber-400" />
                Pending Follow-ups
              </h1>
            </div>
            <div className="space-y-3">
              {stats.upcomingFollowUps.map((f) => {
                const start = new Date(f.scheduled_at);
                const end = new Date(start.getTime() + 30 * 60000);
                const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
                const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                  `Follow-up: ${f.lead_number} - ${f.customer_name}`
                )}&dates=${fmt(start)}/${fmt(end)}&details=${encodeURIComponent(f.notes || "LeadDesk follow-up")}`;
                return (
                  <div
                    key={f.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 border-l-4 border-l-violet-500 bg-white p-4 dark:border-zinc-800 dark:border-l-violet-400 dark:bg-zinc-900"
                  >
                    <div>
                      <div className="font-medium">
                        {f.lead_number} — {f.customer_name}
                      </div>
                      <div className="text-xs text-zinc-500">
                        Due: {start.toLocaleString()} • {f.notes || "No notes"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={gcalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300"
                      >
                        <Calendar className="h-3.5 w-3.5" /> Add to Google Calendar
                      </a>
                      <button
                        type="button"
                        onClick={() => completeFollowUp(f.lead_id, f.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                      </button>
                    </div>
                  </div>
                );
              })}
              {stats.upcomingFollowUps.length === 0 && (
                <p className="text-sm text-zinc-500">No pending follow-ups.</p>
              )}
            </div>
          </div>
        )}

        {/* Analytics */}
        {tab === "analytics" && stats && (
          <AdminAnalytics
            totalLeads={stats.summary.total}
            conversionRate={stats.summary.conversionRate}
            sourceDistribution={stats.charts.sourceDistribution}
            dailyTrends={stats.charts.dailyTrends}
          />
        )}

        {/* Notifications */}
        {tab === "notifications" && stats && (
          <AdminNotifications
            notifications={stats.recentNotifications}
            onMarkAllRead={async () => {
              await fetch("/api/notifications/read-all", { method: "POST" }).catch(() => {});
            }}
          />
        )}

        {/* Settings */}
        {tab === "settings" && (
          <div className="space-y-6">
            <h1 className="ld-page-title flex items-center gap-2.5">
              <Settings className="h-6 w-6 text-slate-500 dark:text-slate-400" />
              Settings
            </h1>
            <ProfileSettingsPanel />
          </div>
        )}

        {/* Users & Roles */}
        {tab === "users" && (
          <div className="space-y-6">
            {/* Heading & Add User button */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#17182A] dark:text-zinc-100">
                  Users &amp; Roles
                </h1>
                <p className="mt-1 text-sm text-[#737487] dark:text-zinc-400">
                  Manage team members and permissions
                </p>
              </div>
              <button
                type="button"
                onClick={() => document.getElementById("add-user-name")?.focus()}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#E91E46] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D1183D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E46] focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add User</span>
              </button>
            </div>

            {/* Existing user creation form */}
            <form
              onSubmit={handleCreateUser}
              className="grid gap-3 rounded-xl border border-[#ECECF2] bg-white p-5 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.1)] sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <input
                id="add-user-name"
                required
                placeholder="Full name"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="h-10 rounded-lg border border-[#ECECF2] bg-white px-3 text-sm text-[#17182A] placeholder:text-[#737487] focus:border-[#E91E46] focus:outline-none focus:ring-2 focus:ring-[#E91E46]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <input
                required
                type="email"
                placeholder="Work email address"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="h-10 rounded-lg border border-[#ECECF2] bg-white px-3 text-sm text-[#17182A] placeholder:text-[#737487] focus:border-[#E91E46] focus:outline-none focus:ring-2 focus:ring-[#E91E46]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <input
                required
                type="password"
                placeholder="Temporary password (min 8)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="h-10 rounded-lg border border-[#ECECF2] bg-white px-3 text-sm text-[#17182A] placeholder:text-[#737487] focus:border-[#E91E46] focus:outline-none focus:ring-2 focus:ring-[#E91E46]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              <div className="flex gap-2">
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="h-10 flex-1 rounded-lg border border-[#ECECF2] bg-white px-2.5 text-sm text-[#17182A] focus:border-[#E91E46] focus:outline-none focus:ring-2 focus:ring-[#E91E46]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  {USER_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg bg-[#E91E46] px-4 text-sm font-semibold text-white transition hover:bg-[#D1183D]"
                >
                  <Plus className="h-4 w-4" /> Add
                </button>
              </div>
              {userMsg && <p className="col-span-full text-xs text-[#737487]">{userMsg}</p>}
            </form>

            {/* Five-column Users Table */}
            <div className="overflow-x-auto rounded-xl border border-[#ECECF2] bg-white shadow-[0_6px_20px_-14px_rgba(23,24,42,0.1)] dark:border-zinc-800 dark:bg-zinc-900">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[#ECECF2] bg-[#FCFBFE] text-xs font-semibold text-[#737487] dark:border-zinc-800 dark:bg-zinc-900/60">
                  <tr>
                    <th className="px-5 py-3.5">Name</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Email</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECF2] dark:divide-zinc-800">
                  {users.map((u) => {
                    const roleLower = (u.role || "").toLowerCase();
                    const roleBadge =
                      roleLower === "admin" || roleLower === "super_admin"
                        ? "bg-[#E8EEFF] text-[#2B4FD9] dark:bg-blue-950/60 dark:text-blue-300"
                        : roleLower === "sales_manager" || roleLower === "manager"
                          ? "bg-[#F0EBFF] text-[#6D28D9] dark:bg-violet-950/60 dark:text-violet-300"
                          : "bg-[#F1F2F5] text-[#17182A] dark:bg-zinc-800 dark:text-zinc-200";

                    return (
                      <tr
                        key={u.id}
                        className="h-[54px] transition hover:bg-[#FCFBFE] dark:hover:bg-zinc-800/40"
                      >
                        <td className="px-5 py-3 font-medium text-[#17182A] dark:text-zinc-100">
                          {u.name}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleBadge}`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-[#737487] dark:text-zinc-400">
                          {u.email}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              u.is_active === false
                                ? "bg-[#F1F2F5] text-[#737487] dark:bg-zinc-800 dark:text-zinc-400"
                                : "bg-[#E1F5EC] text-[#1D7A63] dark:bg-emerald-950/60 dark:text-emerald-300"
                            }`}
                          >
                            {u.is_active === false ? "Inactive" : "Active"}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {u.is_active === false ? (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/users/${u.id}/approve`, { method: "POST" });
                                if (res.ok) {
                                  setUsers((prev) =>
                                    prev.map((x) => (x.id === u.id ? { ...x, is_active: true } : x))
                                  );
                                }
                              }}
                              className="cursor-pointer rounded-lg bg-[#E91E46] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#D1183D]"
                            >
                              Approve
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-[#E91E46]">
                              Edit
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#737487]">
                        No team members found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
          </div>
        </main>
      </div>

      {/* Lead Details Drawer */}
      {selectedLeadId && leadDetail && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-[#FFFFFF] p-4 shadow-2xl sm:p-6 dark:bg-[#151B2A]">
            {/* Header */}
            <div className="mb-6 flex items-start justify-between gap-3 border-b border-[#EEE7EB] pb-4 dark:border-[#30384B]">
              <div className="min-w-0 flex-1">
                <span className="font-mono text-xs font-medium tracking-wide text-[#9A9DA8] dark:text-[#7F8AA3]">
                  {leadDetail.lead.lead_number}
                </span>
                <h2 className="mt-1 break-words text-lg font-semibold leading-snug text-[#171923] sm:text-xl dark:text-[#F5F6FC]">
                  {leadDetail.lead.customer_name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close lead details"
                onClick={() => {
                  setSelectedLeadId(null);
                  setLeadDetail(null);
                }}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-[#737784] transition-colors hover:bg-[#FFF7F9] hover:text-[#171923] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D3F] dark:text-[#A8B0C3] dark:hover:bg-[#20283A] dark:hover:text-[#F5F6FC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 text-sm">
              {/* Quick Actions */}
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`tel:${leadDetail.lead.phone}`}
                  className="inline-flex h-[42px] items-center justify-center gap-2 rounded-[10px] bg-[#E51D3F] px-4 text-sm font-medium text-white transition-colors hover:bg-[#C91635] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D3F] focus-visible:ring-offset-2 dark:bg-[#FF4566] dark:hover:bg-[#FF6680]"
                >
                  <Phone className="h-4 w-4 shrink-0" /> Call
                </a>
                <a
                  href={`mailto:${leadDetail.lead.email}`}
                  className="inline-flex h-[42px] items-center justify-center gap-2 rounded-[10px] border border-[#EEE7EB] bg-[#FFFFFF] px-4 text-sm font-medium text-[#171923] transition-colors hover:bg-[#FFF7F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D3F] dark:border-[#30384B] dark:bg-[#1B2131] dark:text-[#F5F6FC] dark:hover:bg-[#20283A]"
                >
                  <Mail className="h-4 w-4 shrink-0" /> Email
                </a>
                <button
                  type="button"
                  onClick={() => archiveLead(leadDetail.lead.id)}
                  className="inline-flex h-[42px] items-center justify-center gap-2 rounded-[10px] border border-[#F5CBD3] bg-[#FFF0F3] px-4 text-sm font-medium text-[#C91635] transition-colors hover:bg-[#FFE0E6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C91635] disabled:opacity-50 dark:border-[#5C2F42] dark:bg-[#402330] dark:text-[#FF8198] dark:hover:bg-[#512C3D]"
                >
                  <Archive className="h-4 w-4 shrink-0" /> Archive
                </button>
              </div>

              {/* Status, Priority, Assign */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="min-w-0">
                  <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#737784] dark:text-[#A8B0C3]">
                    <CircleDot className="h-3.5 w-3.5 shrink-0" /> Status
                  </label>
                  <select
                    value={leadDetail.lead.status}
                    onChange={(e) => updateLeadField(leadDetail.lead.id, { status: e.target.value })}
                    className="box-border h-[44px] w-full min-w-0 rounded-[10px] border border-[#EEE7EB] bg-[#FFFFFF] px-[14px] text-sm text-[#171923] transition-colors focus:border-[#E51D3F] focus:outline-none focus:ring-2 focus:ring-[#E51D3F]/20 dark:border-[#30384B] dark:bg-[#1B2131] dark:text-[#F5F6FC] dark:focus:border-[#FF4566] dark:focus:ring-[#FF4566]/20"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="min-w-0">
                  <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#737784] dark:text-[#A8B0C3]">
                    <Flag className="h-3.5 w-3.5 shrink-0" /> Priority
                  </label>
                  <select
                    value={leadDetail.lead.priority}
                    onChange={(e) => updateLeadField(leadDetail.lead.id, { priority: e.target.value })}
                    className="box-border h-[44px] w-full min-w-0 rounded-[10px] border border-[#EEE7EB] bg-[#FFFFFF] px-[14px] text-sm text-[#171923] transition-colors focus:border-[#E51D3F] focus:outline-none focus:ring-2 focus:ring-[#E51D3F]/20 dark:border-[#30384B] dark:bg-[#1B2131] dark:text-[#F5F6FC] dark:focus:border-[#FF4566] dark:focus:ring-[#FF4566]/20"
                  >
                    {LEAD_PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="min-w-0">
                  <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#737784] dark:text-[#A8B0C3]">
                    <UserCheck className="h-3.5 w-3.5 shrink-0" /> Assign
                  </label>
                  <select
                    value={leadDetail.lead.assigned_to || ""}
                    onChange={(e) => assignLead(leadDetail.lead.id, e.target.value)}
                    className="box-border h-[44px] w-full min-w-0 rounded-[10px] border border-[#EEE7EB] bg-[#FFFFFF] px-[14px] text-sm text-[#171923] transition-colors focus:border-[#E51D3F] focus:outline-none focus:ring-2 focus:ring-[#E51D3F]/20 dark:border-[#30384B] dark:bg-[#1B2131] dark:text-[#F5F6FC] dark:focus:border-[#FF4566] dark:focus:ring-[#FF4566]/20"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Lead Information Summary */}
              <div className="rounded-[12px] border border-[#EEE7EB] bg-[#FFF7F9] p-4 dark:border-[#30384B] dark:bg-[#20283A]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-[#EEE7EB] pb-2.5 text-xs font-medium text-[#737784] dark:border-[#30384B] dark:text-[#A8B0C3]">
                  <span className="break-words">{leadDetail.lead.service}</span>
                  <span aria-hidden="true">•</span>
                  <span className="break-words">{leadDetail.lead.budget || "No budget"}</span>
                  <span aria-hidden="true">•</span>
                  <span className="break-words">{leadDetail.lead.source}</span>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#171923] dark:text-[#F5F6FC]">
                  {leadDetail.lead.message}
                </p>
              </div>

              {/* Add Note */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add relevant information about this lead"
                  className="box-border h-[44px] w-full min-w-0 flex-1 rounded-[10px] border border-[#EEE7EB] bg-[#FFFFFF] px-[14px] text-sm text-[#171923] placeholder:text-[#9A9DA8] transition-colors focus:border-[#E51D3F] focus:outline-none focus:ring-2 focus:ring-[#E51D3F]/20 dark:border-[#30384B] dark:bg-[#1B2131] dark:text-[#F5F6FC] dark:placeholder:text-[#7F8AA3] dark:focus:border-[#FF4566] dark:focus:ring-[#FF4566]/20"
                />
                <button
                  type="button"
                  disabled={!noteText.trim()}
                  onClick={async () => {
                    if (!noteText.trim()) return;
                    await updateLeadField(leadDetail.lead.id, { note: noteText });
                    setNoteText("");
                  }}
                  className="inline-flex h-[44px] w-full shrink-0 items-center justify-center rounded-[10px] bg-[#E51D3F] px-5 text-sm font-medium text-white transition-colors hover:bg-[#C91635] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D3F] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto dark:bg-[#FF4566] dark:hover:bg-[#FF6680]"
                >
                  Save Note
                </button>
              </div>

              {/* Schedule Follow-up */}
              <div className="space-y-3 rounded-[12px] border border-[#EEE7EB] bg-[#FFFFFF] p-4 dark:border-[#30384B] dark:bg-[#1B2131]">
                <h3 className="text-sm font-semibold text-[#171923] dark:text-[#F5F6FC]">
                  Schedule Follow-up
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="min-w-0">
                    <input
                      type="datetime-local"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className="box-border h-[44px] w-full min-w-0 rounded-[10px] border border-[#EEE7EB] bg-[#FFFFFF] px-[14px] text-sm text-[#171923] transition-colors focus:border-[#E51D3F] focus:outline-none focus:ring-2 focus:ring-[#E51D3F]/20 dark:border-[#30384B] dark:bg-[#20283A] dark:text-[#F5F6FC] dark:focus:border-[#FF4566] dark:focus:ring-[#FF4566]/20"
                    />
                  </div>
                  <div className="min-w-0">
                    <input
                      type="text"
                      value={followUpNotes}
                      onChange={(e) => setFollowUpNotes(e.target.value)}
                      placeholder="Discussion and outcome"
                      className="box-border h-[44px] w-full min-w-0 rounded-[10px] border border-[#EEE7EB] bg-[#FFFFFF] px-[14px] text-sm text-[#171923] placeholder:text-[#9A9DA8] transition-colors focus:border-[#E51D3F] focus:outline-none focus:ring-2 focus:ring-[#E51D3F]/20 dark:border-[#30384B] dark:bg-[#20283A] dark:text-[#F5F6FC] dark:placeholder:text-[#7F8AA3] dark:focus:border-[#FF4566] dark:focus:ring-[#FF4566]/20"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => scheduleFollowUp(leadDetail.lead.id)}
                  className="inline-flex h-[42px] w-full items-center justify-center rounded-[10px] bg-[#E51D3F] px-5 text-sm font-medium text-white transition-colors hover:bg-[#C91635] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E51D3F] disabled:opacity-50 sm:w-auto dark:bg-[#FF4566] dark:hover:bg-[#FF6680]"
                >
                  Save Reminder
                </button>
              </div>

              {/* Activity Timeline */}
              <div className="pt-1">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#171923] dark:text-[#F5F6FC]">
                  <History className="h-4 w-4 text-[#737784] dark:text-[#A8B0C3]" /> Activity Timeline
                </h3>
                <div className="relative space-y-4 before:absolute before:bottom-2 before:left-[9px] before:top-2 before:w-px before:bg-[#EEE7EB] dark:before:bg-[#30384B]">
                  {leadDetail.activities.map((a) => {
                    const desc = a.description.toLowerCase();
                    const dotColor = desc.includes("completed")
                      ? "bg-[#21804A] dark:bg-[#4ADE80]"
                      : desc.includes("overdue")
                        ? "bg-[#986313] dark:bg-[#FBBF24]"
                        : desc.includes("assign")
                          ? "bg-blue-500"
                          : desc.includes("follow-up")
                            ? "bg-violet-500"
                            : "bg-[#E51D3F] dark:bg-[#FF4566]";
                    return (
                      <div key={a.id} className="relative flex gap-3.5 pl-0">
                        <span
                          className={`relative z-10 mt-1.5 h-[19px] w-[19px] shrink-0 rounded-full border-4 border-[#FFFFFF] dark:border-[#151B2A] ${dotColor}`}
                        />
                        <div className="min-w-0 flex-1 pb-1">
                          <div className="break-words text-sm font-medium leading-snug text-[#171923] dark:text-[#F5F6FC]">
                            {a.description}
                          </div>
                          <div className="mt-1 text-xs text-[#737784] dark:text-[#A8B0C3]">
                            {a.user_name || "System"} • {new Date(a.created_at).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
