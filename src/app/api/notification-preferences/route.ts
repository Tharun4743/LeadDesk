import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT * FROM notification_preferences WHERE user_id = ${auth.user.userId} LIMIT 1
    `;
    if (rows.length === 0) {
      const inserted = await sql`
        INSERT INTO notification_preferences (user_id)
        VALUES (${auth.user.userId})
        RETURNING *
      `;
      return NextResponse.json({ ok: true, preferences: inserted[0] });
    }
    return NextResponse.json({ ok: true, preferences: rows[0] });
  } catch (err) {
    console.error("[api/notification-preferences] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load preferences" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const updated = await sql`
      INSERT INTO notification_preferences (
        user_id, in_app_enabled, email_enabled, telegram_enabled,
        assignment_alerts, task_reminders, followup_alerts, deal_updates, daily_summary
      )
      VALUES (
        ${auth.user.userId},
        ${body.in_app_enabled !== false},
        ${body.email_enabled !== false},
        ${body.telegram_enabled !== false},
        ${body.assignment_alerts !== false},
        ${body.task_reminders !== false},
        ${body.followup_alerts !== false},
        ${body.deal_updates !== false},
        ${body.daily_summary !== false}
      )
      ON CONFLICT (user_id) DO UPDATE SET
        in_app_enabled = EXCLUDED.in_app_enabled,
        email_enabled = EXCLUDED.email_enabled,
        telegram_enabled = EXCLUDED.telegram_enabled,
        assignment_alerts = EXCLUDED.assignment_alerts,
        task_reminders = EXCLUDED.task_reminders,
        followup_alerts = EXCLUDED.followup_alerts,
        deal_updates = EXCLUDED.deal_updates,
        daily_summary = EXCLUDED.daily_summary,
        updated_at = NOW()
      RETURNING *
    `;
    return NextResponse.json({ ok: true, preferences: updated[0] });
  } catch (err) {
    console.error("[api/notification-preferences] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update preferences" }, { status: 500 });
  }
}
