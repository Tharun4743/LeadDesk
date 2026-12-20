import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let dbOk = false;
  let failedNotifications = 0;
  let pendingOutbox = 0;
  let failedLogins24h = 0;

  try {
    const sql = getSql();
    await sql`SELECT 1`;
    dbOk = true;

    const [notifRows, outboxRows, loginRows] = await Promise.all([
      sql`SELECT COUNT(*)::int AS count FROM notification_logs WHERE status = 'FAILED'`,
      sql`SELECT COUNT(*)::int AS count FROM notification_outbox WHERE status = 'PENDING'`,
      sql`SELECT COUNT(*)::int AS count FROM audit_logs WHERE action = 'LOGIN_FAILED' AND created_at >= NOW() - INTERVAL '24 hours'`,
    ]);

    failedNotifications = notifRows[0]?.count ?? 0;
    pendingOutbox = outboxRows[0]?.count ?? 0;
    failedLogins24h = loginRows[0]?.count ?? 0;
  } catch (err) {
    console.error("[api/admin/system-health] check failed:", err);
  }

  return NextResponse.json({
    ok: true,
    health: {
      api: "ok",
      database: dbOk ? "connected" : "error",
      failedNotifications,
      pendingOutbox,
      failedLogins24h,
      checkedAt: new Date().toISOString(),
    },
  });
}
