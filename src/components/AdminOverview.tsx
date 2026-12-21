"use client";

import React, { useMemo } from "react";
import { CalendarClock, CheckCircle2, UserPlus } from "lucide-react";

interface LeadItem {
  id: string;
  lead_number: string;
  customer_name: string;
  source: string;
  status: string;
  created_at: string;
}

interface FollowUpItem {
  id: string;
  lead_id: string;
  lead_number: string;
  customer_name: string;
  scheduled_at: string;
  notes: string;
  status: string;
}

interface TrendPoint {
  day: string;
  count: number;
}

interface AdminOverviewProps {
  totalLeads: number;
  followUpsCount: number;
  convertedCount: number;
  dailyTrends: TrendPoint[];
  leads: LeadItem[];
  upcomingFollowUps: FollowUpItem[];
  onOpenLead: (leadId: string) => void;
  onNavigateTab: (tab: "leads" | "calendar" | "analytics") => void;
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const absMin = Math.round(Math.abs(diffMs) / 60000);
  const future = diffMs < 0;

  if (absMin < 1) return "Just now";
  if (absMin < 60) return future ? `In ${absMin}m` : `${absMin}m ago`;
  const absHr = Math.round(absMin / 60);
  if (absHr < 24) return future ? `In ${absHr}h` : `${absHr}h ago`;
  const absDay = Math.round(absHr / 24);
  if (absDay < 30) return future ? `In ${absDay}d` : `${absDay}d ago`;
  return date.toLocaleDateString();
}

function formatShortLabel(dayStr: string): string {
  const d = new Date(dayStr);
  if (Number.isNaN(d.getTime())) return dayStr;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function AdminOverview({
  totalLeads,
  followUpsCount,
  convertedCount,
  dailyTrends,
  leads,
  upcomingFollowUps,
  onOpenLead,
  onNavigateTab,
}: AdminOverviewProps) {
  const chart = useMemo(() => {
    const points = dailyTrends.slice(-6);
    if (points.length === 0) return null;

    const width = 560;
    const height = 220;
    const padLeft = 36;
    const padRight = 20;
    const padTop = 20;
    const padBottom = 34;

    const maxVal = Math.max(...points.map((p) => Number(p.count) || 0), 4);
    const yMax = Math.ceil(maxVal / 4) * 4;
    const innerW = width - padLeft - padRight;
    const innerH = height - padTop - padBottom;

    const coords = points.map((p, i) => {
      const x =
        points.length === 1
          ? padLeft + innerW / 2
          : padLeft + (i / (points.length - 1)) * innerW;
      const val = Number(p.count) || 0;
      const y = padTop + innerH - (val / yMax) * innerH;
      return { x, y, val, label: formatShortLabel(p.day) };
    });

    const linePath = coords
      .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(" ");

    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
        : "";

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      value: Math.round(yMax * t),
      y: padTop + innerH - t * innerH,
    }));

    return { width, height, coords, linePath, areaPath, yTicks };
  }, [dailyTrends]);

  const activities = useMemo(() => {
    const items: Array<{
      id: string;
      leadId: string;
      type: "new" | "followup" | "converted";
      title: string;
      subtitle: string;
      timestamp: string;
      sortTime: number;
    }> = [];

    for (const lead of leads.slice(0, 6)) {
      const isConverted = lead.status.toLowerCase() === "converted";
      items.push({
        id: `lead-${lead.id}`,
        leadId: lead.id,
        type: isConverted ? "converted" : "new",
        title: isConverted
          ? "Lead converted"
          : `New lead from ${lead.source || "Website"}`,
        subtitle: `${lead.lead_number} • ${lead.customer_name}`,
        timestamp: formatRelativeTime(lead.created_at),
        sortTime: new Date(lead.created_at).getTime() || 0,
      });
    }

    for (const fu of upcomingFollowUps.slice(0, 4)) {
      items.push({
        id: `fu-${fu.id}`,
        leadId: fu.lead_id,
        type: "followup",
        title: "Follow-up scheduled",
        subtitle: `${fu.lead_number} • ${fu.customer_name}`,
        timestamp: formatRelativeTime(fu.scheduled_at),
        sortTime: new Date(fu.scheduled_at).getTime() || 0,
      });
    }

    return items.sort((a, b) => b.sortTime - a.sortTime).slice(0, 5);
  }, [leads, upcomingFollowUps]);

  const kpis = [
    {
      label: "Total Leads",
      value: totalLeads,
      onClick: () => onNavigateTab("leads"),
    },
    {
      label: "Follow-ups",
      value: followUpsCount,
      onClick: () => onNavigateTab("calendar"),
    },
    {
      label: "Converted",
      value: convertedCount,
      onClick: () => onNavigateTab("analytics"),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Main heading */}
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-[#17182A] dark:text-zinc-100">
          Overview
        </h1>
        <p className="mt-1 text-sm text-[#737487] dark:text-zinc-400">
          Here&apos;s what&apos;s happening with your leads
        </p>
      </div>

      {/* Three equal-width KPI cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.onClick}
            className="flex min-h-[124px] cursor-pointer flex-col items-start justify-center rounded-xl border border-[#ECECF2] bg-white p-6 text-left shadow-[0_6px_20px_-14px_rgba(23,24,42,0.12)] transition duration-150 hover:border-[#F47D91] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF3655] dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-[#E51D3F]"
          >
            <span className="text-sm font-medium text-[#737487] dark:text-zinc-400">
              {kpi.label}
            </span>
            <span className="mt-2 text-3xl font-bold tracking-tight text-[#17182A] dark:text-zinc-100">
              {kpi.value.toLocaleString()}
            </span>
          </button>
        ))}
      </div>

      {/* Lower section: Lead Growth (~62%) + Recent Activity (~38%) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Lead Growth chart */}
        <section
          aria-labelledby="lead-growth-title"
          className="rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.12)] dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-7"
        >
          <div className="mb-5 flex items-center justify-between">
            <h2
              id="lead-growth-title"
              className="text-base font-semibold text-[#17182A] dark:text-zinc-100"
            >
              Lead Growth
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("analytics")}
              className="cursor-pointer text-xs font-semibold text-[#EF3655] hover:underline"
            >
              Full analytics
            </button>
          </div>

          {!chart ? (
            <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-[#ECECF2] text-sm text-[#737487] dark:border-zinc-700 dark:text-zinc-400">
              Not enough lead data yet to plot growth.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chart.width} ${chart.height}`}
                className="h-auto w-full min-w-[320px]"
                role="img"
                aria-label="Lead growth line chart based on actual lead counts"
              >
                <defs>
                  <linearGradient id="ldGrowthArea" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FCEEF2" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#FCEEF2" stopOpacity="0.05" />
                  </linearGradient>
                </defs>

                {chart.yTicks.map((tick) => (
                  <g key={tick.value}>
                    <line
                      x1="36"
                      y1={tick.y}
                      x2={chart.width - 20}
                      y2={tick.y}
                      stroke="currentColor"
                      className="text-[#ECECF2] dark:text-zinc-800"
                      strokeWidth="1"
                    />
                    <text
                      x="28"
                      y={tick.y + 4}
                      textAnchor="end"
                      fontSize="11"
                      className="fill-[#737487] dark:fill-zinc-400"
                    >
                      {tick.value}
                    </text>
                  </g>
                ))}

                {chart.areaPath && (
                  <path d={chart.areaPath} fill="url(#ldGrowthArea)" />
                )}

                <path
                  d={chart.linePath}
                  fill="none"
                  stroke="#EF3655"
                  strokeWidth="2.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {chart.coords.map((pt, idx) => (
                  <g key={`${pt.label}-${idx}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="4.5"
                      fill="#EF3655"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    >
                      <title>{`${pt.label}: ${pt.val} leads`}</title>
                    </circle>
                    <text
                      x={pt.x}
                      y={chart.height - 10}
                      textAnchor="middle"
                      fontSize="11"
                      className="fill-[#737487] dark:fill-zinc-400"
                    >
                      {pt.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </section>

        {/* Recent Activity */}
        <section
          aria-labelledby="recent-activity-title"
          className="rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.12)] dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="recent-activity-title"
              className="text-base font-semibold text-[#17182A] dark:text-zinc-100"
            >
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("leads")}
              className="cursor-pointer text-xs font-semibold text-[#EF3655] hover:underline"
            >
              View all
            </button>
          </div>

          {activities.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-[#ECECF2] text-sm text-[#737487] dark:border-zinc-700 dark:text-zinc-400">
              No recent activity yet.
            </div>
          ) : (
            <ul className="divide-y divide-[#ECECF2]/70 dark:divide-zinc-800">
              {activities.map((item) => {
                const isFollowUp = item.type === "followup";
                const iconClass = isFollowUp
                  ? "bg-[#EBF7F3] text-[#319477] dark:bg-emerald-950/50 dark:text-emerald-400"
                  : "bg-[#FCEEF2] text-[#EF3655] dark:bg-rose-950/50 dark:text-rose-400";

                const Icon =
                  item.type === "converted"
                    ? CheckCircle2
                    : isFollowUp
                    ? CalendarClock
                    : UserPlus;

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onOpenLead(item.leadId)}
                      className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-1 py-3 text-left transition hover:bg-[#FCFBFE] dark:hover:bg-zinc-800/40"
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${iconClass}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-[#17182A] dark:text-zinc-100">
                          {item.title}
                        </div>
                        <div className="truncate text-xs text-[#737487] dark:text-zinc-400">
                          {item.subtitle}
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-[#737487] dark:text-zinc-400">
                        {item.timestamp}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
