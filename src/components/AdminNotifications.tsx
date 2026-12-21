"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, UserPlus } from "lucide-react";

interface NotificationItem {
  id: string;
  lead_number?: string;
  customer_name?: string;
  channel: string;
  status: string;
  error_message?: string;
  attempts: number;
  sent_at: string;
}

interface AdminNotificationsProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => Promise<void>;
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const absMin = Math.round(Math.abs(diffMs) / 60000);

  if (absMin < 1) return "Just now";
  if (absMin < 60) return `${absMin}m ago`;
  const absHr = Math.round(absMin / 60);
  if (absHr < 24) return `${absHr}h ago`;
  const absDay = Math.round(absHr / 24);
  if (absDay < 30) return `${absDay}d ago`;
  return date.toLocaleDateString();
}

export function AdminNotifications({
  notifications,
  onMarkAllRead,
}: AdminNotificationsProps) {
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());

  const items = useMemo(() => {
    return notifications.filter((n) => {
      const isRead = readIds.has(n.id);
      if (filter === "unread") return !isRead;
      if (filter === "read") return isRead;
      return true;
    });
  }, [notifications, filter, readIds]);

  async function handleMarkAll() {
    await onMarkAllRead();
    setReadIds(new Set(notifications.map((n) => n.id)));
  }

  return (
    <div className="space-y-6">
      {/* Heading & subtitle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#17182A] dark:text-zinc-100">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[#737487] dark:text-zinc-400">
            Stay updated with the latest alerts
          </p>
        </div>

        <button
          type="button"
          onClick={handleMarkAll}
          className="cursor-pointer rounded-lg border border-[#ECECF2] bg-white px-3.5 py-2 text-xs font-semibold text-[#17182A] transition hover:border-[#E91E46] hover:text-[#E91E46] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          Mark all read
        </button>
      </div>

      {/* Filter tabs: All / Unread / Read */}
      <div
        role="tablist"
        aria-label="Notification filters"
        className="flex items-center gap-6 border-b border-[#ECECF2] dark:border-zinc-800"
      >
        {(["all", "unread", "read"] as const).map((tabKey) => {
          const active = filter === tabKey;
          const label =
            tabKey === "all" ? "All" : tabKey === "unread" ? "Unread" : "Read";
          return (
            <button
              key={tabKey}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tabKey)}
              className={`relative cursor-pointer pb-3 text-sm font-semibold transition ${
                active
                  ? "text-[#E91E46] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:rounded-full after:bg-[#E91E46]"
                  : "text-[#737487] hover:text-[#17182A] dark:text-zinc-400 dark:hover:text-zinc-100"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Notification list card */}
      <div className="overflow-hidden rounded-xl border border-[#ECECF2] bg-white shadow-[0_6px_20px_-14px_rgba(23,24,42,0.1)] dark:border-zinc-800 dark:bg-zinc-900">
        {items.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-[#737487] dark:text-zinc-400">
            {filter === "unread"
              ? "No unread notifications."
              : filter === "read"
                ? "No read notifications yet."
                : "No notifications yet."}
          </div>
        ) : (
          <ul className="divide-y divide-[#ECECF2] dark:divide-zinc-800">
            {items.map((n) => {
              const isRead = readIds.has(n.id);
              const isFollowUp = (n.channel || "").toLowerCase() === "telegram";
              const isSystem = !n.lead_number && !isFollowUp;

              const iconStyle = isFollowUp
                ? "bg-[#E9F0FF] text-[#2B4FD9]"
                : isSystem
                  ? "bg-[#EEEAFE] text-[#6D28D9]"
                  : "bg-[#FCE8ED] text-[#E91E46]";

              const Icon = isFollowUp
                ? CalendarClock
                : isSystem
                  ? CheckCircle2
                  : UserPlus;

              const title = n.lead_number
                ? `New lead received (${n.lead_number})`
                : isFollowUp
                  ? "Follow-up alert sent"
                  : "System notification";

              const description = n.error_message
                ? n.error_message
                : n.customer_name
                  ? `Notification for ${n.customer_name} • Status: ${n.status}`
                  : `Channel: ${n.channel || "system"} • Status: ${n.status}`;

              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setReadIds((prev) => new Set(prev).add(n.id))
                    }
                    className={`flex w-full cursor-pointer items-center gap-4 px-5 py-4 text-left transition hover:bg-[#FCFBFE] dark:hover:bg-zinc-800/40 ${
                      !isRead ? "bg-[#FFF9FB] dark:bg-rose-950/10" : "bg-white dark:bg-zinc-900"
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconStyle}`}
                      aria-hidden="true"
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`truncate text-sm text-[#17182A] dark:text-zinc-100 ${
                            !isRead ? "font-semibold" : "font-medium"
                          }`}
                        >
                          {title}
                        </span>
                        {!isRead && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-[#E91E46]"
                            aria-label="Unread"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#737487] dark:text-zinc-400">
                        {description}
                      </p>
                    </div>

                    <span className="shrink-0 text-xs font-medium text-[#737487]">
                      {formatRelativeTime(n.sent_at)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
