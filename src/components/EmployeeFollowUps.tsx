"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, Search } from "lucide-react";

interface FollowUpRow {
  id: string;
  lead_id: string;
  lead_number: string;
  customer_name: string;
  scheduled_at: string;
  notes: string;
  status: string;
}

interface EmployeeFollowUpsProps {
  followUps: FollowUpRow[];
}

type Category = "today" | "overdue" | "upcoming" | "completed";

function classify(f: FollowUpRow): Category {
  const s = (f.status || "").toUpperCase();
  if (s === "COMPLETED" || s === "DONE") return "completed";
  const d = new Date(f.scheduled_at);
  if (Number.isNaN(d.getTime())) return "upcoming";

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endToday = startToday + 86400000 - 1;
  const t = d.getTime();

  if (t < startToday) return "overdue";
  if (t <= endToday) return "today";
  return "upcoming";
}

export function EmployeeFollowUps({ followUps }: EmployeeFollowUpsProps) {
  const [category, setCategory] = useState<Category>("today");
  const [search, setSearch] = useState("");

  const counts = useMemo(() => {
    const c = { today: 0, overdue: 0, upcoming: 0, completed: 0 };
    for (const f of followUps) {
      c[classify(f)]++;
    }
    return c;
  }, [followUps]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return followUps
      .filter((f) => classify(f) === category)
      .filter((f) => {
        if (!q) return true;
        return (
          (f.customer_name || "").toLowerCase().includes(q) ||
          (f.lead_number || "").toLowerCase().includes(q) ||
          (f.notes || "").toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          (new Date(a.scheduled_at).getTime() || 0) -
          (new Date(b.scheduled_at).getTime() || 0)
      );
  }, [followUps, category, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.025em] text-[#17182A]">
          Follow-ups
        </h1>
        <p className="mt-1 text-sm text-[#737487]">
          Manage your lead follow-up activities and deadlines.
        </p>
      </div>

      {/* Three summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Today's Follow-ups", value: counts.today },
          { label: "Overdue Follow-ups", value: counts.overdue },
          { label: "Completed Follow-ups", value: counts.completed },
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

      {/* Category tabs + Search + List */}
      <div className="rounded-xl border border-[#ECECF2] bg-white p-5 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.1)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Follow-up categories">
            {(
              [
                { id: "today", label: "Today" },
                { id: "overdue", label: "Overdue" },
                { id: "upcoming", label: "Upcoming" },
                { id: "completed", label: "Completed" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={category === t.id}
                onClick={() => setCategory(t.id)}
                className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  category === t.id
                    ? "bg-[#FCEEF2] text-[#E91E46]"
                    : "text-[#737487] hover:bg-[#FCFBFE] hover:text-[#17182A]"
                }`}
              >
                {t.label} ({counts[t.id]})
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737487]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search follow-ups..."
              aria-label="Search follow-ups"
              className="h-10 w-full rounded-lg border border-[#ECECF2] bg-white pl-9 pr-3 text-sm text-[#17182A] placeholder:text-[#737487] focus:border-[#E91E46] focus:outline-none focus:ring-2 focus:ring-[#E91E46]/20"
            />
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#ECECF2] py-12 text-center text-sm text-[#737487]">
              No {category} follow-ups found.
            </div>
          ) : (
            filtered.map((f) => {
              const cat = classify(f);
              const badge =
                cat === "overdue"
                  ? "bg-rose-50 text-rose-700"
                  : cat === "today"
                    ? "bg-[#FCEEF2] text-[#E91E46]"
                    : cat === "completed"
                      ? "bg-[#E1F5EC] text-[#1D7A63]"
                      : "bg-[#EDE8FA] text-[#6D28D9]";

              return (
                <div
                  key={f.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECECF2] p-4 transition hover:bg-[#FCFBFE]"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FCEEF2] text-[#E91E46]">
                      <CalendarClock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#17182A]">
                        {f.customer_name}{" "}
                        <span className="font-mono text-xs font-normal text-[#737487]">
                          ({f.lead_number})
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#737487]">
                        {f.notes || "Scheduled follow-up"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-[#737487]">
                      {new Date(f.scheduled_at).toLocaleString()}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badge}`}>
                      {cat}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
