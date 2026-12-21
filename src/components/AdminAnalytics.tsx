"use client";

import React, { useMemo } from "react";

interface SourceItem {
  source: string;
  count: number;
}

interface TrendPoint {
  day: string;
  count: number;
}

interface AdminAnalyticsProps {
  totalLeads: number;
  conversionRate: number;
  sourceDistribution: SourceItem[];
  dailyTrends: TrendPoint[];
}

const DOUGHNUT_COLORS = ["#E91E46", "#F47D91", "#F2A66A", "#EFA6BC", "#737487"];

function formatShortLabel(dayStr: string): string {
  const d = new Date(dayStr);
  if (Number.isNaN(d.getTime())) return dayStr;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function AdminAnalytics({
  totalLeads,
  conversionRate,
  sourceDistribution,
  dailyTrends,
}: AdminAnalyticsProps) {
  // Lead Sources doughnut geometry
  const doughnut = useMemo(() => {
    const valid = sourceDistribution
      .map((s) => ({
        source: s.source || "Unknown",
        count: Number(s.count) || 0,
      }))
      .filter((s) => s.count > 0);

    const sum = valid.reduce((acc, s) => acc + s.count, 0);
    if (sum === 0) return null;

    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const segments = valid.slice(0, 5).map((item, idx) => {
      const fraction = item.count / sum;
      const pct = Math.round(fraction * 100);
      const dash = fraction * circumference;
      const seg = {
        ...item,
        pct,
        color: DOUGHNUT_COLORS[idx % DOUGHNUT_COLORS.length],
        strokeDasharray: `${dash} ${circumference - dash}`,
        strokeDashoffset: -offset,
      };
      offset += dash;
      return seg;
    });

    return { segments, sum, radius };
  }, [sourceDistribution]);

  // Conversion Trend / lead trend bar chart geometry
  const bars = useMemo(() => {
    const points = dailyTrends.slice(-6);
    if (points.length === 0) return null;

    const maxVal = Math.max(...points.map((p) => Number(p.count) || 0), 4);
    const yMax = Math.ceil(maxVal / 4) * 4;
    return {
      yMax,
      yTicks: [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t)),
      items: points.map((p) => ({
        label: formatShortLabel(p.day),
        count: Number(p.count) || 0,
        heightPct: Math.max(4, Math.round(((Number(p.count) || 0) / yMax) * 100)),
      })),
    };
  }, [dailyTrends]);

  return (
    <div className="space-y-6">
      {/* Heading & date-range control */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#17182A] dark:text-zinc-100">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-[#737487] dark:text-zinc-400">
            Insights into your CRM performance
          </p>
        </div>

        <select
          aria-label="Analytics date range"
          defaultValue="30d"
          className="h-10 rounded-lg border border-[#ECECF2] bg-white px-3.5 text-sm font-medium text-[#17182A] focus:border-[#E91E46] focus:outline-none focus:ring-2 focus:ring-[#E91E46]/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <option value="30d">Last 30 Days</option>
        </select>
      </div>

      {/* Three equal-width KPI cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="flex min-h-[112px] flex-col justify-center rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.12)] dark:border-zinc-800 dark:bg-zinc-900">
          <span className="text-sm font-medium text-[#737487] dark:text-zinc-400">
            Total Leads
          </span>
          <span className="mt-2 text-3xl font-bold tracking-tight text-[#17182A] dark:text-zinc-100">
            {totalLeads.toLocaleString()}
          </span>
        </div>

        <div className="flex min-h-[112px] flex-col justify-center rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.12)] dark:border-zinc-800 dark:bg-zinc-900">
          <span className="text-sm font-medium text-[#737487] dark:text-zinc-400">
            Conversion Rate
          </span>
          <span className="mt-2 text-3xl font-bold tracking-tight text-[#17182A] dark:text-zinc-100">
            {conversionRate}%
          </span>
        </div>

        <div className="flex min-h-[112px] flex-col justify-center rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.12)] dark:border-zinc-800 dark:bg-zinc-900">
          <span className="text-sm font-medium text-[#737487] dark:text-zinc-400">
            Avg. Response
          </span>
          <span className="mt-2 text-3xl font-bold tracking-tight text-[#17182A] dark:text-zinc-100">
            —
          </span>
        </div>
      </div>

      {/* Two equal-width chart cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Lead Sources doughnut chart */}
        <section
          aria-labelledby="lead-sources-title"
          className="rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.12)] dark:border-zinc-800 dark:bg-zinc-900"
        >
          <h2
            id="lead-sources-title"
            className="mb-5 text-base font-bold text-[#17182A] dark:text-zinc-100"
          >
            Lead Sources
          </h2>

          {!doughnut ? (
            <div className="flex h-[200px] items-center justify-center rounded-xl border border-dashed border-[#ECECF2] text-sm text-[#737487] dark:border-zinc-700 dark:text-zinc-400">
              No lead source data yet.
            </div>
          ) : (
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-around">
              <div className="relative h-40 w-40 shrink-0">
                <svg
                  viewBox="0 0 160 160"
                  className="h-full w-full -rotate-90"
                  role="img"
                  aria-label="Lead sources doughnut chart"
                >
                  <circle
                    cx="80"
                    cy="80"
                    r={doughnut.radius}
                    fill="none"
                    stroke="#F4F2F7"
                    strokeWidth="24"
                  />
                  {doughnut.segments.map((seg) => (
                    <circle
                      key={seg.source}
                      cx="80"
                      cy="80"
                      r={doughnut.radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="24"
                      strokeDasharray={seg.strokeDasharray}
                      strokeDashoffset={seg.strokeDashoffset}
                    >
                      <title>{`${seg.source}: ${seg.count} (${seg.pct}%)`}</title>
                    </circle>
                  ))}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-[#17182A] dark:text-zinc-100">
                    {doughnut.sum}
                  </span>
                  <span className="text-[11px] font-medium text-[#737487]">
                    leads
                  </span>
                </div>
              </div>

              <ul className="w-full space-y-2.5 sm:w-auto sm:min-w-[160px]">
                {doughnut.segments.map((seg) => (
                  <li
                    key={seg.source}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="flex items-center gap-2 text-[#17182A] dark:text-zinc-200">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: seg.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{seg.source}</span>
                    </span>
                    <span className="font-semibold text-[#737487]">
                      {seg.pct}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Conversion Trend vertical bar chart */}
        <section
          aria-labelledby="conversion-trend-title"
          className="rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.12)] dark:border-zinc-800 dark:bg-zinc-900"
        >
          <h2
            id="conversion-trend-title"
            className="mb-5 text-base font-bold text-[#17182A] dark:text-zinc-100"
          >
            Conversion Trend
          </h2>

          {!bars ? (
            <div className="flex h-[200px] items-center justify-center rounded-xl border border-dashed border-[#ECECF2] text-sm text-[#737487] dark:border-zinc-700 dark:text-zinc-400">
              No trend data yet.
            </div>
          ) : (
            <div className="flex h-[200px] items-end justify-around gap-3 border-b border-[#ECECF2] pb-2 pt-4 dark:border-zinc-800">
              {bars.items.map((item) => (
                <div
                  key={item.label}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <div
                    className="w-full max-w-[36px] rounded-t-md bg-gradient-to-t from-[#E91E46] to-[#F47D91] transition-all"
                    style={{ height: `${item.heightPct}%` }}
                    title={`${item.label}: ${item.count}`}
                  />
                  <span className="text-[11px] font-medium text-[#737487]">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
