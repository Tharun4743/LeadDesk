import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { sendTestTelegramNotification } from "@/lib/telegram";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const headerSecret =
    request.headers.get("x-cron-secret") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!secret || headerSecret !== secret) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sql = getSql();
    const due = await sql`
      SELECT id, entity_type, entity_id, remind_at
      FROM reminder_schedules
      WHERE status = 'pending' AND remind_at <= NOW()
      ORDER BY remind_at ASC
      LIMIT 25
    `;

    let sent = 0;
    for (const item of due as Array<{ id: string }>) {
      const res = await sendTestTelegramNotification();
      if (res.ok) {
        await sql`
          UPDATE reminder_schedules
          SET status = 'sent', sent_at = NOW(), attempts = attempts + 1
          WHERE id = ${item.id}
        `;
        sent++;
      } else {
        await sql`
          UPDATE reminder_schedules
          SET status = 'failed', last_error = ${res.error || "Telegram failed"}, attempts = attempts + 1
          WHERE id = ${item.id}
        `;
      }
    }

    return NextResponse.json({ ok: true, processed: due.length, sent });
  } catch (err) {
    console.error("[api/internal/reminders/process] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to process reminders" }, { status: 500 });
  }
}
