"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, User } from "lucide-react";

interface FollowUpItem {
  id: string;
  lead_id: string;
  lead_number: string;
  customer_name: string;
  scheduled_at: string;
  notes: string;
  status: string;
}

interface FollowUpCalendarProps {
  followUps: FollowUpItem[];
  onOpenLead: (leadId: string) => void;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatAppointmentLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;

  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  const timeStr = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

  if (isSameDay(date, now)) return `Today, ${timeStr}`;
  if (isSameDay(date, tomorrow)) return `Tomorrow, ${timeStr}`;

  const dateStr = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  return `${dateStr}, ${timeStr}`;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function FollowUpCalendar({
  followUps,
  onOpenLead,
}: FollowUpCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date>(today);

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      }),
    [viewYear, viewMonth]
  );

  // Build dynamic 7-column calendar cells
  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ date: Date | null; key: string }> = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push({ date: null, key: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        date: new Date(viewYear, viewMonth, d),
        key: `${viewYear}-${viewMonth}-${d}`,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  // Index dates that have scheduled follow-ups
  const followUpDaySet = useMemo(() => {
    const set = new Set<string>();
    for (const f of followUps) {
      const d = new Date(f.scheduled_at);
      if (!Number.isNaN(d.getTime())) {
        set.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
      }
    }
    return set;
  }, [followUps]);

  const sortedFollowUps = useMemo(
    () =>
      [...followUps].sort(
        (a, b) =>
          (new Date(a.scheduled_at).getTime() || 0) -
          (new Date(b.scheduled_at).getTime() || 0)
      ),
    [followUps]
  );

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function goToday() {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(now);
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#17182A] dark:text-zinc-100">
          Follow-up Calendar
        </h1>
        <p className="mt-1 text-sm text-[#737487] dark:text-zinc-400">
          Never miss a follow-up
        </p>
      </div>

      {/* Two-column layout: Calendar (~62%) + Upcoming Follow-ups (~38%) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Monthly Calendar Card */}
        <section
          aria-label="Monthly follow-up calendar"
          className="rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.12)] dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-7"
        >
          {/* Month controls */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#ECECF2] text-[#737487] transition hover:border-[#E91E46] hover:text-[#E91E46] dark:border-zinc-700"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="min-w-[140px] text-center text-lg font-bold text-[#17182A] dark:text-zinc-100">
                {monthLabel}
              </h2>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#ECECF2] text-[#737487] transition hover:border-[#E91E46] hover:text-[#E91E46] dark:border-zinc-700"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={goToday}
              className="cursor-pointer rounded-lg border border-[#ECECF2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#17182A] transition hover:border-[#E91E46] hover:text-[#E91E46] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              Today
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#737487]">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-2">
                {day}
              </div>
            ))}
          </div>

          {/* Date cells */}
          <div className="mt-1 grid grid-cols-7 gap-1 text-center">
            {calendarCells.map((cell) => {
              if (!cell.date) {
                return <div key={cell.key} className="h-11" />;
              }

              const isSelected = isSameDay(cell.date, selectedDate);
              const isTodayDate = isSameDay(cell.date, today);
              const hasEvent = followUpDaySet.has(cell.key);

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDate(cell.date!)}
                  className="flex h-11 cursor-pointer flex-col items-center justify-center rounded-xl transition hover:bg-[#FCFBFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E46] dark:hover:bg-zinc-800/50"
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-sm transition ${
                      isSelected
                        ? "bg-[#E91E46] font-bold text-white shadow-sm"
                        : isTodayDate
                          ? "border border-[#E91E46] font-bold text-[#E91E46]"
                          : "font-medium text-[#17182A] dark:text-zinc-200"
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>
                  {hasEvent && (
                    <span
                      className={`mt-0.5 h-1 w-1 rounded-full ${
                        isSelected ? "bg-[#E91E46]" : "bg-[#E91E46]"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Upcoming Follow-ups Card */}
        <section
          aria-labelledby="upcoming-followups-title"
          className="rounded-xl border border-[#ECECF2] bg-white p-6 shadow-[0_6px_20px_-14px_rgba(23,24,42,0.12)] dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-5"
        >
          <h2
            id="upcoming-followups-title"
            className="mb-5 text-base font-bold text-[#17182A] dark:text-zinc-100"
          >
            Upcoming Follow-ups
          </h2>

          {sortedFollowUps.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-[#ECECF2] px-4 text-center text-sm text-[#737487] dark:border-zinc-700 dark:text-zinc-400">
              No upcoming follow-ups scheduled.
            </div>
          ) : (
            <ul className="space-y-3">
              {sortedFollowUps.slice(0, 6).map((f, idx) => {
                const iconBg =
                  idx % 2 === 0
                    ? "bg-[#FCEEF2] text-[#E91E46]"
                    : "bg-[#F0F0FC] text-[#5B5FC7]";
                return (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => onOpenLead(f.lead_id)}
                      className="flex w-full cursor-pointer items-center gap-3.5 rounded-xl p-2.5 text-left transition hover:bg-[#FCFBFE] dark:hover:bg-zinc-800/40"
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconBg}`}
                        aria-hidden="true"
                      >
                        <User className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-[#17182A] dark:text-zinc-100">
                          {formatAppointmentLabel(f.scheduled_at)}
                        </div>
                        <div className="truncate text-xs text-[#737487] dark:text-zinc-400">
                          {f.customer_name}
                        </div>
                      </div>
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
