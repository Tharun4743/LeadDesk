import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function POST() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    await sql`
      UPDATE user_notifications
      SET is_read = TRUE, read_at = NOW()
      WHERE user_id = ${auth.user.userId} AND is_read = FALSE
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/notifications/read-all] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to mark all read" }, { status: 500 });
  }
}
