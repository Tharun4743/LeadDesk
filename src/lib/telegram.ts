import { getSql } from "./neon";

export interface LeadNotificationData {
  id: string;
  lead_number: string;
  customer_name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  budget: string;
  source: string;
  status: string;
  created_at: string | Date;
}

const MAX_ATTEMPTS = 3;

function formatDate(d: string | Date): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatLeadTelegramMessage(lead: LeadNotificationData): string {
  return [
    "🔔 NEW CUSTOMER ENQUIRY",
    "",
    `Lead ID: ${lead.lead_number}`,
    "",
    `👤 Customer: ${lead.customer_name}`,
    `📧 Email: ${lead.email}`,
    `📱 Phone: ${lead.phone}`,
    `🏢 Company: ${lead.company || "N/A"}`,
    `💼 Service: ${lead.service}`,
    `💰 Budget: ${lead.budget || "Not Disclosed"}`,
    `🌐 Source: ${lead.source}`,
    "",
    `📅 Received: ${formatDate(lead.created_at)}`,
    `🟡 Status: ${lead.status}`,
    "",
    "Open LeadDesk dashboard to manage this enquiry.",
  ].join("\n");
}

async function sendTelegramText(
  text: string
): Promise<{ ok: boolean; attempts: number; error?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return { ok: false, attempts: 0, error: "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured" };
  }

  let lastError = "Unknown Telegram error";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
        }),
      });

      if (res.ok) {
        return { ok: true, attempts: attempt };
      }

      const errBody = await res.text().catch(() => "");
      lastError = `HTTP ${res.status}: ${errBody.slice(0, 200)}`;
      // Do not retry 4xx client errors (e.g. bad chat_id or token)
      if (res.status >= 400 && res.status < 500) {
        return { ok: false, attempts: attempt, error: lastError };
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network error";
    }

    if (attempt < MAX_ATTEMPTS) {
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }

  return { ok: false, attempts: MAX_ATTEMPTS, error: lastError };
}

/**
 * Sends a Telegram notification for a newly created lead, preventing duplicates
 * and logging the outcome to notification_logs. Never throws.
 */
export async function notifyNewLead(lead: LeadNotificationData): Promise<void> {
  try {
    const sql = getSql();
    // Prevent duplicate notifications if already SENT for this lead
    const existing = await sql`
      SELECT id FROM notification_logs
      WHERE lead_id = ${lead.id} AND channel = 'telegram' AND status = 'SENT'
      LIMIT 1
    `;
    if (existing.length > 0) {
      return;
    }

    const message = formatLeadTelegramMessage(lead);
    const result = await sendTelegramText(message);

    const status = !process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID
      ? "SKIPPED"
      : result.ok
      ? "SENT"
      : "FAILED";

    await sql`
      INSERT INTO notification_logs (lead_id, channel, status, error_message, attempts)
      VALUES (${lead.id}, 'telegram', ${status}, ${result.error ?? null}, ${Math.max(1, result.attempts)})
    `;
  } catch (err) {
    console.error("[telegram] notifyNewLead failed:", err);
  }
}

export async function notifyFollowUpDue(params: {
  leadId: string;
  leadNumber: string;
  customerName: string;
  notes: string;
  scheduledAt: string;
}): Promise<boolean> {
  const text = [
    "⏰ FOLLOW-UP REMINDER DUE",
    "",
    `Lead ID: ${params.leadNumber}`,
    `👤 Customer: ${params.customerName}`,
    `📅 Scheduled: ${formatDate(params.scheduledAt)}`,
    `📝 Notes: ${params.notes || "No notes"}`,
  ].join("\n");

  const result = await sendTelegramText(text);
  try {
    const sql = getSql();
    await sql`
      INSERT INTO notification_logs (lead_id, channel, status, error_message, attempts)
      VALUES (${params.leadId}, 'telegram', ${result.ok ? "SENT" : "FAILED"}, ${result.error ?? null}, ${Math.max(1, result.attempts)})
    `;
  } catch (err) {
    console.error("[telegram] failed to log follow-up notification:", err);
  }
  return result.ok;
}

export async function sendTestTelegramNotification(): Promise<{
  ok: boolean;
  error?: string;
}> {
  const text = [
    "🔔 LeadDesk Test Notification",
    "",
    "Telegram Bot API connection is working.",
    `Timestamp: ${new Date().toISOString()}`,
  ].join("\n");

  const result = await sendTelegramText(text);
  return { ok: result.ok, error: result.error };
}

/**
 * Role-aware Telegram event dispatcher that respects telegram_account_links,
 * active user status, and notification_preferences. Never throws.
 */
export async function notifyTelegramEvent(params: {
  eventType: string;
  title: string;
  lines: string[];
  targetUserId?: string | null;
  roles?: string[];
  leadId?: string | null;
}): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;

  try {
    const sql = getSql();
    const text = [params.title, "", ...params.lines].join("\n");

    const recipients = params.targetUserId
      ? await sql`
          SELECT tal.telegram_user_id::text AS chat_id
          FROM telegram_account_links tal
          JOIN users u ON tal.user_id = u.id
          LEFT JOIN notification_preferences np ON u.id = np.user_id
          WHERE tal.user_id = ${params.targetUserId}
            AND tal.status = 'active'
            AND u.is_active = TRUE
            AND COALESCE(np.telegram_enabled, TRUE) = TRUE
        `
      : await sql`
          SELECT tal.telegram_user_id::text AS chat_id
          FROM telegram_account_links tal
          JOIN users u ON tal.user_id = u.id
          LEFT JOIN notification_preferences np ON u.id = np.user_id
          WHERE tal.status = 'active'
            AND u.is_active = TRUE
            AND u.role = ANY(${params.roles ?? ["super_admin", "admin"]})
            AND COALESCE(np.telegram_enabled, TRUE) = TRUE
        `;

    const chatIds = new Set<string>(
      (recipients as Array<{ chat_id: string }>).map((r) => r.chat_id)
    );
    if (!params.targetUserId && process.env.TELEGRAM_CHAT_ID) {
      chatIds.add(process.env.TELEGRAM_CHAT_ID);
    }

    for (const chatId of chatIds) {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
      }).catch(() => null);

      const ok = Boolean(res && res.ok);
      await sql`
        INSERT INTO notification_logs (lead_id, channel, status, error_message, attempts)
        VALUES (${params.leadId ?? null}, 'telegram', ${ok ? "SENT" : "FAILED"}, ${ok ? null : "Telegram send failed"}, 1)
      `.catch(() => {});
    }
  } catch (err) {
    console.error("[telegram] notifyTelegramEvent failed:", err);
  }
}
