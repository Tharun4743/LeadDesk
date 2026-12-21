import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { notifyFollowUpDue } from "@/lib/telegram";
import { retryPendingWebhooks } from "@/lib/webhookOutbox";

/**
 * GET /api/cron/daily
 * 1. Returns yesterday's (Asia/Kolkata) lead counts grouped by status and budget.
 * 2. Checks pending due follow-ups and sends Telegram reminders.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const headerSecret =
    request.headers.get("x-cron-secret") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    "";

  const expectedBuf = Buffer.from(secret || "");
  const actualBuf = Buffer.from(headerSecret);
  if (
    !secret ||
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sql = getSql();

    const [statusRows, budgetRows, dueFollowUps] = await Promise.all([
      sql`
        SELECT status, COUNT(*)::int AS count
        FROM leads
        WHERE archived = FALSE
          AND (created_at AT TIME ZONE 'Asia/Kolkata')::date = ((NOW() AT TIME ZONE 'Asia/Kolkata')::date - 1)
        GROUP BY status
      `,
      sql`
        SELECT COALESCE(NULLIF(budget, ''), 'Not Decided') AS budget, COUNT(*)::int AS count
        FROM leads
        WHERE archived = FALSE
          AND (created_at AT TIME ZONE 'Asia/Kolkata')::date = ((NOW() AT TIME ZONE 'Asia/Kolkata')::date - 1)
        GROUP BY COALESCE(NULLIF(budget, ''), 'Not Decided')
      `,
      sql`
        SELECT f.id, f.lead_id, f.scheduled_at, f.notes, l.lead_number, l.customer_name
        FROM follow_ups f
        JOIN leads l ON f.lead_id = l.id
        WHERE f.status = 'PENDING'
          AND f.notification_sent = FALSE
          AND f.scheduled_at <= NOW()
        ORDER BY f.scheduled_at ASC
        LIMIT 25
      `,
    ]);

    const byStatus: Record<string, number> = {};
    let totalLeads = 0;
    for (const r of statusRows as Array<{ status: string; count: number }>) {
      byStatus[r.status] = r.count;
      totalLeads += r.count;
    }

    const byBudget: Record<string, number> = {};
    for (const r of budgetRows as Array<{ budget: string; count: number }>) {
      byBudget[r.budget] = r.count;
    }

    let sentCount = 0;
    const dueList = dueFollowUps as Array<{
      id: string;
      lead_id: string;
      scheduled_at: string;
      notes: string;
      lead_number: string;
      customer_name: string;
    }>;
    for (let i = 0; i < dueList.length; i += 5) {
      const batch = dueList.slice(i, i + 5);
      await Promise.allSettled(
        batch.map(async (item) => {
          const ok = await notifyFollowUpDue({
            leadId: item.lead_id,
            leadNumber: item.lead_number,
            customerName: item.customer_name,
            notes: item.notes,
            scheduledAt: item.scheduled_at,
          });
          if (ok) {
            await sql`UPDATE follow_ups SET notification_sent = TRUE WHERE id = ${item.id}`;
            sentCount++;
          }
        })
      );
    }

    const webhookRetry = await retryPendingWebhooks();

    // Purge expired rate-limit & processed Telegram update records to prevent unbounded growth
    await sql`DELETE FROM rate_limit_records WHERE created_at < NOW() - INTERVAL '2 hours'`.catch((err) => {
      console.error("[cron/daily] rate_limit_records purge failed:", err);
    });
    await sql`DELETE FROM telegram_processed_updates WHERE processed_at < NOW() - INTERVAL '7 days'`.catch((err) => {
      console.error("[cron/daily] telegram_processed_updates purge failed:", err);
    });

    const yesterday = new Date(Date.now() + 5.5 * 3600 * 1000 - 86400 * 1000)
      .toISOString()
      .slice(0, 10);

    return NextResponse.json({
      ok: true,
      date: yesterday,
      timezone: "Asia/Kolkata",
      totalLeads,
      byStatus,
      byBudget,
      followUpsChecked: dueFollowUps.length,
      followUpsSent: sentCount,
      webhookRetries: webhookRetry,
    });
  } catch (err) {
    console.error("[api/cron/daily] failed:", err);
    return NextResponse.json({ ok: false, error: "Cron job failed" }, { status: 500 });
  }
}
