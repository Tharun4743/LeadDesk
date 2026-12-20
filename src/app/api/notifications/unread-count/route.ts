import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT COUNT(*)::int AS count
      FROM user_notifications
      WHERE user_id = ${auth.user.userId} AND is_read = FALSE
    `;
    return NextResponse.json({ ok: true, count: rows[0]?.count ?? 0 });
  } catch (err) {
    console.error("[api/notifications/unread-count] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load unread count" }, { status: 500 });
  }
}
