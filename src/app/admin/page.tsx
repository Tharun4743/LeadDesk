"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LeadDeskLogo } from "@/components/LeadDeskLogo";
import { ProfileSettingsPanel } from "@/components/ProfileSettingsPanel";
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
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab") as NavTab | null;
      const valid: NavTab[] = ["overview", "leads", "new", "followups", "calendar", "notifications", "analytics", "users", "settings"];
      if (p && valid.includes(p)) {
        setTabState(p);
      } else {
        window.history.replaceState(null, "", "/admin?tab=overview");
      }
    }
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
          roles: ["super_admin", "admin"],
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
          roles: ["super_admin", "admin"],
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
            <button
              type="button"
              onClick={() => setDark(!dark)}
              aria-label="Toggle theme"
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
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
                <button
                  type="button"
                  onClick={() => setDark(!dark)}
                  aria-label="Toggle theme"
                  title="Toggle Light/Dark Mode"
                  className="rounded-xl border border-[#E8E3F5] bg-white p-2 text-[#77758F] shadow-sm transition hover:text-[#171638] dark:border-zinc-800 dark:bg-zinc-900 dark:text-amber-400 dark:hover:text-amber-300"
                >
                  {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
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
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="ld-page-title">
                  Welcome back, {me?.name || "Team"}!
                </h1>
                <p className="text-sm text-[#77758F] dark:text-zinc-400">
                  Here&apos;s what&apos;s happening with your leads today.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab("leads")}
                  className="rounded-xl border border-[#E8E3F5] bg-white px-3 py-1.5 text-xs font-semibold text-[#171638] shadow-sm hover:bg-[#F3F0FF] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  View Leads
                </button>
                <button
                  type="button"
                  onClick={() => setTab("analytics")}
                  className="rounded-xl bg-[#6D28D9] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#5B21B6]"
                >
                  View Reports
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Leads", value: stats.summary.total, border: "border-t-2 border-t-indigo-500", text: "text-indigo-600 dark:text-indigo-400", badge: "bg-indigo-500", icon: <Users className="h-5 w-5 text-white" /> },
                { label: "New Leads", value: stats.summary.new, border: "border-t-2 border-t-emerald-500", text: "text-emerald-600 dark:text-emerald-400", badge: "bg-emerald-500", icon: <UserPlus className="h-5 w-5 text-white" /> },
                { label: "Contacted", value: stats.summary.contacted, border: "border-t-2 border-t-sky-500", text: "text-sky-600 dark:text-sky-400", badge: "bg-sky-500", icon: <Phone className="h-5 w-5 text-white" /> },
                { label: "Qualified", value: stats.summary.qualified, border: "border-t-2 border-t-violet-500", text: "text-violet-600 dark:text-violet-400", badge: "bg-violet-500", icon: <CheckCircle2 className="h-5 w-5 text-white" /> },
                { label: "Proposals Sent", value: stats.summary.proposalSent, border: "border-t-2 border-t-amber-500", text: "text-amber-600 dark:text-amber-400", badge: "bg-amber-500", icon: <Send className="h-5 w-5 text-white" /> },
                { label: "Converted", value: stats.summary.converted, border: "border-t-2 border-t-green-500", text: "text-green-600 dark:text-green-400", badge: "bg-green-500", icon: <UserCheck className="h-5 w-5 text-white" /> },
                { label: "Lost", value: stats.summary.lost, border: "border-t-2 border-t-rose-500", text: "text-rose-600 dark:text-rose-400", badge: "bg-rose-500", icon: <X className="h-5 w-5 text-white" /> },
                { label: "Conversion Rate", value: `${stats.summary.conversionRate}%`, border: "border-t-2 border-t-cyan-500", text: "text-cyan-600 dark:text-cyan-400", badge: "bg-cyan-500", icon: <ChartNoAxesCombined className="h-5 w-5 text-white" /> },
              ].map((card) => (
                <div
                  key={card.label}
                  className={`flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-[#141418] ${card.border}`}
                >
                  <div>
                    <div className="text-xs font-medium uppercase text-zinc-500 dark:text-zinc-400">{card.label}</div>
                    <div className={`mt-2 text-2xl font-bold ${card.text}`}>{card.value}</div>
                  </div>
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm ${card.badge}`}>
                    {card.icon}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="ld-card-title">Recent Leads</h2>
                  <button
                    type="button"
                    onClick={() => setTab("leads")}
                    className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    View all
                  </button>
                </div>
                {leads.length === 0 ? (
                  <p className="text-sm text-zinc-500">No leads yet.</p>
                ) : (
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {leads.slice(0, 5).map((l) => (
                      <div
                        key={l.id}
                        onClick={() => openLead(l.id)}
                        className="flex cursor-pointer items-center justify-between py-2.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                      >
                        <div>
                          <div className="font-medium">
                            <span className="mr-2 font-mono text-xs text-zinc-400">{l.lead_number}</span>
                            {l.customer_name}
                          </div>
                          <div className="text-xs text-zinc-500">{l.service}</div>
                        </div>
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {l.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="ld-card-title">Service Demand</h2>
                  <button
                    type="button"
                    onClick={() => setTab("analytics")}
                    className="text-xs font-medium text-cyan-600 hover:underline dark:text-cyan-400"
                  >
                    Full analytics
                  </button>
                </div>
                <div className="space-y-3">
                  {stats.charts.serviceDistribution.map((row) => (
                    <div key={row.service} className="flex items-center justify-between text-sm">
                      <span className="text-zinc-700 dark:text-zinc-300">{row.service}</span>
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs font-semibold dark:bg-zinc-800">
                        {row.count}
                      </span>
                    </div>
                  ))}
                  {stats.charts.serviceDistribution.length === 0 && (
                    <p className="text-sm text-zinc-500">No service data yet.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="ld-card-title">Upcoming Follow-ups</h2>
                <button
                  type="button"
                  onClick={() => setTab("calendar")}
                  className="text-xs font-medium text-violet-600 hover:underline dark:text-violet-400"
                >
                  Open Calendar
                </button>
              </div>
              {stats.upcomingFollowUps.length === 0 ? (
                <p className="text-sm text-zinc-500">No pending follow-ups.</p>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {stats.upcomingFollowUps.slice(0, 3).map((f) => (
                    <div key={f.id} className="flex items-center justify-between py-2 text-sm">
                      <div>
                        <span className="mr-2 font-mono text-xs text-zinc-400">{f.lead_number}</span>
                        <span className="font-medium">{f.customer_name}</span>
                        <span className="ml-2 text-xs text-zinc-500">• {f.notes || "Follow-up"}</span>
                      </div>
                      <span className="text-xs text-zinc-500">{new Date(f.scheduled_at).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Leads Table */}
        {(tab === "leads" || tab === "new") && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="ld-page-title flex items-center gap-2.5">
                {tab === "new" ? (
                  <UserPlus className="h-6 w-6 text-emerald-500 dark:text-emerald-400" />
                ) : (
                  <Users className="h-6 w-6 text-blue-500 dark:text-blue-400" />
                )}
                {tab === "new" ? "New Leads" : "All Leads"}
              </h1>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    value={q}
                    onChange={(e) => {
                      setQ(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search by name, email, phone or company"
                    className="rounded-lg border border-zinc-300 bg-white py-1.5 pl-9 pr-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>
                {tab === "leads" && (
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <option value="">All Statuses</option>
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                )}
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                >
                  <option value="">All Priorities</option>
                  {LEAD_PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <select
                  value={serviceFilter}
                  onChange={(e) => setServiceFilter(e.target.value)}
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                >
                  <option value="">All Services</option>
                  {SERVICE_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as "newest" | "oldest")}
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 text-xs uppercase text-zinc-500 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3">Lead ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Assigned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {leads.map((l) => (
                    <tr
                      key={l.id}
                      onClick={() => openLead(l.id)}
                      className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    >
                      <td className="px-4 py-3 font-mono text-xs">{l.lead_number}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{l.customer_name}</div>
                        <div className="text-xs text-zinc-500">{l.email}</div>
                      </td>
                      <td className="px-4 py-3">{l.service}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            l.status === "NEW"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : l.status === "CONTACTED"
                                ? "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                                : l.status === "QUALIFIED"
                                  ? "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
                                  : l.status === "CONVERTED"
                                    ? "bg-green-50 text-green-700 dark:bg-green-950/60 dark:text-green-300"
                                    : l.status === "LOST"
                                      ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                      : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            l.priority === "URGENT"
                              ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                              : l.priority === "HIGH"
                                ? "bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300"
                                : l.priority === "MEDIUM"
                                  ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {l.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">
                        {l.assigned_to_name || "Unassigned"}
                      </td>
                    </tr>
                  ))}
                  {leads.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                        No leads found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-zinc-300 px-3 py-1 disabled:opacity-40 dark:border-zinc-700"
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-zinc-300 px-3 py-1 disabled:opacity-40 dark:border-zinc-700"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Follow-ups & Calendar */}
        {(tab === "followups" || tab === "calendar") && stats && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="ld-page-title flex items-center gap-2.5">
                {tab === "calendar" ? (
                  <Calendar className="h-6 w-6 text-violet-500 dark:text-violet-400" />
                ) : (
                  <CalendarClock className="h-6 w-6 text-amber-500 dark:text-amber-400" />
                )}
                {tab === "calendar" ? "Follow-up Calendar" : "Pending Follow-ups"}
              </h1>
              {tab === "calendar" && (
                <a
                  href="https://calendar.google.com/calendar/r"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-700 transition hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300 dark:hover:bg-violet-900/60"
                >
                  <Calendar className="h-3.5 w-3.5" /> Open Google Calendar
                </a>
              )}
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
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="ld-page-title flex items-center gap-2.5">
                <ChartNoAxesCombined className="h-6 w-6 text-cyan-500 dark:text-cyan-400" />
                Analytics &amp; Reports
              </h1>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const rows = [
                      ["Category", "Item", "Count"],
                      ...stats.charts.byStatus.map((r) => ["Status", r.status, String(r.count)]),
                      ...stats.charts.serviceDistribution.map((r) => ["Service", r.service, String(r.count)]),
                      ...stats.charts.sourceDistribution.map((r) => ["Source", r.source, String(r.count)]),
                      ...stats.charts.dailyTrends.map((r) => ["Daily Trend", r.day, String(r.count)]),
                    ];
                    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
                    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "leaddesk-analytics-report.csv";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="ld-btn-secondary text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> Export Excel CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="ld-btn-primary text-xs"
                >
                  Print / Save Visual Report
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-indigo-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Total Leads</div>
                <div className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">{stats.summary.total}</div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-violet-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Qualification Rate</div>
                <div className="mt-1 text-2xl font-bold text-violet-600 dark:text-violet-400">
                  {stats.summary.total > 0 ? Math.round((stats.summary.qualified / stats.summary.total) * 100) : 0}%
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-emerald-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Top Service</div>
                <div className="mt-1 truncate text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {stats.charts.serviceDistribution[0]?.service || "—"}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-l-4 border-l-amber-500 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-medium uppercase text-zinc-500">Top Source</div>
                <div className="mt-1 truncate text-lg font-bold text-amber-600 dark:text-amber-400">
                  {stats.charts.sourceDistribution[0]?.source || "—"}
                </div>
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 border-t-2 border-t-indigo-500 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="ld-card-title mb-4 text-indigo-600">Leads by Status</h2>
                <div className="space-y-3">
                  {stats.charts.byStatus.map((row) => {
                    const max = Math.max(1, ...stats.charts.byStatus.map((r) => Number(r.count)));
                    const pct = Math.round((Number(row.count) / max) * 100);
                    return (
                      <div key={row.status} className="space-y-1 text-sm">
                        <div className="flex items-center justify-between">
                          <span>{row.status}</span>
                          <span className="font-mono font-semibold">{row.count}</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-t-2 border-t-emerald-500 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="ld-card-title mb-4 text-emerald-600">Service Demand</h2>
                <div className="space-y-3">
                  {stats.charts.serviceDistribution.map((row) => {
                    const max = Math.max(1, ...stats.charts.serviceDistribution.map((r) => Number(r.count)));
                    const pct = Math.round((Number(row.count) / max) * 100);
                    return (
                      <div key={row.service} className="space-y-1 text-sm">
                        <div className="flex items-center justify-between">
                          <span>{row.service}</span>
                          <span className="font-mono font-semibold">{row.count}</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-t-2 border-t-amber-500 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="ld-card-title mb-4 text-amber-600">Enquiry Sources</h2>
                <div className="space-y-3">
                  {stats.charts.sourceDistribution.map((row) => {
                    const max = Math.max(1, ...stats.charts.sourceDistribution.map((r) => Number(r.count)));
                    const pct = Math.round((Number(row.count) / max) * 100);
                    return (
                      <div key={row.source} className="space-y-1 text-sm">
                        <div className="flex items-center justify-between">
                          <span>{row.source}</span>
                          <span className="font-mono font-semibold">{row.count}</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 border-t-2 border-t-cyan-500 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="ld-card-title mb-4 text-cyan-600">Last 30 Days Trend</h2>
                <div className="flex h-40 items-end gap-3 pt-4">
                  {stats.charts.dailyTrends.map((row) => {
                    const max = Math.max(1, ...stats.charts.dailyTrends.map((r) => Number(r.count)));
                    const pct = Math.max(12, Math.round((Number(row.count) / max) * 100));
                    return (
                      <div key={row.day} className="flex flex-1 flex-col items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">{row.count}</span>
                        <div className="flex h-24 w-full items-end justify-center">
                          <div
                            className="w-full max-w-[40px] rounded-t-md bg-cyan-500 transition-all"
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-zinc-500">{row.day.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Notifications */}
        {tab === "notifications" && stats && (
          <div className="mx-auto max-w-2xl rounded-2xl border border-[#E9E2F5] bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Bell className="h-5 w-5 text-[#6D28D9] dark:text-violet-400" />
                <h1 className="text-lg font-bold text-[#252044] dark:text-zinc-100">Notifications</h1>
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  {stats.recentNotifications.length} logs
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/notifications/read-all", { method: "POST" }).catch(() => {});
                    setTestResult("All notifications marked as read.");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE5FF] px-3 py-1.5 text-xs font-semibold text-[#6D28D9] transition hover:bg-[#E2D6FF] dark:bg-violet-950/60 dark:text-violet-300"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark all read
                </button>
                <button
                  type="button"
                  onClick={handleTestTelegram}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#6D28D9] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#5B21B6]"
                >
                  <Send className="h-3.5 w-3.5" /> Test Telegram
                </button>
              </div>
            </div>

            {testResult && (
              <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                {testResult}
              </p>
            )}

            <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
              {stats.recentNotifications.map((n, idx) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-4 transition ${
                    idx === 0
                      ? "border-[#D8CCFF] bg-[#F8F6FF] dark:border-violet-800/60 dark:bg-violet-950/20"
                      : "border-[#E9E2F5] bg-white dark:border-zinc-800 dark:bg-zinc-900"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E9E2F5] bg-white text-xs font-bold text-[#6D28D9] shadow-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-violet-300">
                      {(n.channel || "LD").slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#6D28D9] dark:text-violet-400">
                        {n.channel === "telegram" ? "Telegram Notification" : "Lead Notification"}
                      </div>
                      <p className="mt-0.5 text-sm font-medium text-[#252044] dark:text-zinc-100">
                        {n.lead_number ? `Lead ${n.lead_number}` : "Test Alert"} —{" "}
                        <span
                          className={
                            n.status === "SENT"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : n.status === "SKIPPED"
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-rose-600 dark:text-rose-400"
                          }
                        >
                          {n.status}
                        </span>
                      </p>
                      {n.error_message && (
                        <p className="mt-1 text-xs text-rose-500">{n.error_message}</p>
                      )}
                      <p className="mt-1 text-xs text-[#77738F] dark:text-zinc-400">
                        Attempts: {n.attempts}
                      </p>
                    </div>
                  </div>
                  {idx === 0 && (
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#6D28D9]" />
                  )}
                </div>
              ))}
              {stats.recentNotifications.length === 0 && (
                <p className="py-8 text-center text-sm text-[#77738F] dark:text-zinc-400">
                  No notifications yet.
                </p>
              )}
            </div>
          </div>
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
            <h1 className="ld-page-title flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 text-fuchsia-500 dark:text-fuchsia-400" />
              Users &amp; Roles
            </h1>
            <form
              onSubmit={handleCreateUser}
              className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-5 sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <input
                required
                placeholder="Enter the employee's full name"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
              />
              <input
                required
                type="email"
                placeholder="Enter the employee's work email address"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
              />
              <input
                required
                type="password"
                placeholder="Create a temporary password (min 8 chars)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
              />
              <div className="flex gap-2">
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="flex-1 rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                >
                  {USER_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" /> Add
                </button>
              </div>
              {userMsg && <p className="col-span-full text-xs text-zinc-500">{userMsg}</p>}
            </form>

            <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 text-xs uppercase text-zinc-500 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-medium">{u.name}</td>
                      <td className="px-4 py-3">{u.email}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-medium ${
                              u.role === "admin"
                                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                                : u.role === "sales_manager"
                                  ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            }`}
                          >
                            {u.role}
                          </span>
                          {u.is_active === false && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/users/${u.id}/approve`, { method: "POST" });
                                if (res.ok) {
                                  setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, is_active: true } : x)));
                                }
                              }}
                              className="rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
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
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-xl dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
              <div>
                <span className="font-mono text-xs text-zinc-500">
                  {leadDetail.lead.lead_number}
                </span>
                <h2 className="text-xl font-bold">{leadDetail.lead.customer_name}</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedLeadId(null);
                  setLeadDetail(null);
                }}
                className="rounded-lg p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 text-sm">
              {/* Quick Actions */}
              <div className="flex flex-wrap gap-2">
                <a
                  href={`tel:${leadDetail.lead.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  <Phone className="h-4 w-4" /> Call
                </a>
                <a
                  href={`mailto:${leadDetail.lead.email}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  <Mail className="h-4 w-4" /> Email
                </a>
                <button
                  type="button"
                  onClick={() => archiveLead(leadDetail.lead.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/40"
                >
                  <Archive className="h-4 w-4" /> Archive
                </button>
              </div>

              {/* Status, Priority, Assign */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs text-zinc-500">
                    <CircleDot className="h-3.5 w-3.5" /> Status
                  </label>
                  <select
                    value={leadDetail.lead.status}
                    onChange={(e) => updateLeadField(leadDetail.lead.id, { status: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs text-zinc-500">
                    <Flag className="h-3.5 w-3.5" /> Priority
                  </label>
                  <select
                    value={leadDetail.lead.priority}
                    onChange={(e) => updateLeadField(leadDetail.lead.id, { priority: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  >
                    {LEAD_PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs text-zinc-500">
                    <UserCheck className="h-3.5 w-3.5" /> Assign
                  </label>
                  <select
                    value={leadDetail.lead.assigned_to || ""}
                    onChange={(e) => assignLead(leadDetail.lead.id, e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Message */}
              <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-950">
                <div className="text-xs font-medium text-zinc-500">
                  {leadDetail.lead.service} • {leadDetail.lead.budget || "No budget"} • {leadDetail.lead.source}
                </div>
                <p className="mt-1 whitespace-pre-wrap">{leadDetail.lead.message}</p>
              </div>

              {/* Add Note */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add relevant information about this lead"
                  className="flex-1 rounded-lg border border-zinc-300 bg-transparent px-3 py-1.5 text-sm dark:border-zinc-700"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!noteText.trim()) return;
                    await updateLeadField(leadDetail.lead.id, { note: noteText });
                    setNoteText("");
                  }}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  Save Note
                </button>
              </div>

              {/* Schedule Follow-up */}
              <div className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                <div className="font-medium">Schedule Follow-up</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="datetime-local"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="rounded-lg border border-zinc-300 bg-transparent px-2 py-1.5 text-xs dark:border-zinc-700"
                  />
                  <input
                    type="text"
                    value={followUpNotes}
                    onChange={(e) => setFollowUpNotes(e.target.value)}
                    placeholder="Record the follow-up discussion and outcome"
                    className="rounded-lg border border-zinc-300 bg-transparent px-2 py-1.5 text-xs dark:border-zinc-700"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => scheduleFollowUp(leadDetail.lead.id)}
                  className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  Save Reminder
                </button>
              </div>

              {/* Activity Timeline */}
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 font-semibold">
                  <History className="h-4 w-4" /> Activity Timeline
                </h3>
                <div className="space-y-2">
                  {leadDetail.activities.map((a) => (
                    <div key={a.id} className="border-l-2 border-indigo-500 pl-3 text-xs">
                      <div className="font-medium">{a.description}</div>
                      <div className="text-zinc-500">
                        {a.user_name || "System"} • {new Date(a.created_at).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
