"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";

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

interface EmployeeMyLeadsProps {
  leads: LeadRow[];
}

type StatusTab = "all" | "new" | "in_progress" | "converted";

export function EmployeeMyLeads({ leads }: EmployeeMyLeadsProps) {
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [search, setSearch] = useState("");

  const counts = useMemo(() => {
    let newCount = 0;
    let inProgress = 0;
    let converted = 0;
    for (const l of leads) {
      const s = (l.status || "").toUpperCase();
      if (s === "NEW") newCount++;
      else if (s === "CONVERTED") converted++;
      else inProgress++;
    }
    return { total: leads.length, newCount, inProgress, converted };
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      const s = (l.status || "").toUpperCase();
      if (statusTab === "new" && s !== "NEW") return false;
      if (statusTab === "converted" && s !== "CONVERTED") return false;
      if (statusTab === "in_progress" && (s === "NEW" || s === "CONVERTED")) return false;
      if (!q) return true;
      return (
        (l.customer_name || "").toLowerCase().includes(q) ||
        (l.email || "").toLowerCase().includes(q) ||
        (l.phone || "").toLowerCase().includes(q) ||
        (l.lead_number || "").toLowerCase().includes(q)
      );
    });
  }, [leads, statusTab, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.025em] text-[#17182A]">
          My Leads
        </h1>
        <p className="mt-1 text-sm text-[#737487]">
          Manage and track the leads assigned to you.
        </p>
      </div>

      {/* Four summary KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Assigned", value: counts.total },
          { label: "In Progress", value: counts.inProgress },
          { label: "Pending", value: counts.newCount },
          { label: "Converted", value: counts.converted },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#ECECF2] bg-white p-5 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.1)]"
          >
            <div className="text-sm font-medium text-[#737487]">{kpi.label}</div>
            <div className="mt-2 text-3xl font-bold text-[#17182A]">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Filter tabs + Search */}
      <div className="rounded-xl border border-[#ECECF2] bg-white p-5 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.1)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Lead status filters">
            {(
              [
                { id: "all", label: "All Leads" },
                { id: "new", label: "New" },
                { id: "in_progress", label: "In Progress" },
                { id: "converted", label: "Converted" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={statusTab === t.id}
                onClick={() => setStatusTab(t.id)}
                className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  statusTab === t.id
                    ? "bg-[#FCEEF2] text-[#E91E46]"
                    : "text-[#737487] hover:bg-[#FCFBFE] hover:text-[#17182A]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737487]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads by name, email or phone…"
              aria-label="Search assigned leads"
              className="h-10 w-full rounded-lg border border-[#ECECF2] bg-white pl-9 pr-3 text-sm text-[#17182A] placeholder:text-[#737487] focus:border-[#E91E46] focus:outline-none focus:ring-2 focus:ring-[#E91E46]/20"
            />
          </div>
        </div>

        {/* Leads table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-[#ECECF2] bg-[#FCFBFE] text-xs font-semibold text-[#737487]">
              <tr>
                <th className="px-4 py-3">Lead</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECF2]">
              {filteredLeads.map((l) => {
                const s = (l.status || "").toUpperCase();
                const badge =
                  s === "NEW"
                    ? "bg-[#E8EEFF] text-[#2B4FD9]"
                    : s === "CONVERTED"
                      ? "bg-[#E1F5EC] text-[#1D7A63]"
                      : "bg-[#FCEEF2] text-[#E91E46]";
                return (
                  <tr key={l.id} className="transition hover:bg-[#FCFBFE]">
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#17182A]">{l.customer_name}</div>
                      <div className="font-mono text-xs text-[#737487]">{l.lead_number}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#737487]">
                      <div>{l.email}</div>
                      <div>{l.phone}</div>
                    </td>
                    <td className="px-4 py-3.5 text-[#17182A]">{l.service}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge}`}>
                        {l.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-[#737487]">
                      {new Date(l.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                );
              })}
              {filteredLeads.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#737487]">
                    No assigned leads match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
