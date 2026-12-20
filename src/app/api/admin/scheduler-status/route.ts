import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const counts = await sql`
      SELECT status, COUNT(*)::int AS count
      FROM reminder_schedules
      GROUP BY status
    `;
    return NextResponse.json({
      ok: true,
      scheduler: "Vercel Cron (daily 09:00 UTC) + on-demand /api/internal/reminders/process",
      counts,
    });
  } catch (err) {
    console.error("[api/admin/scheduler-status] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load scheduler status" }, { status: 500 });
  }
}
