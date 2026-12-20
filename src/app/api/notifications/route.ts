import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const unreadOnly = searchParams.get("unread") === "true";

  try {
    const sql = getSql();
    const notifications = await sql`
      SELECT * FROM user_notifications
      WHERE user_id = ${auth.user.userId}
        AND (${!unreadOnly} OR is_read = FALSE)
      ORDER BY created_at DESC
      LIMIT 100
    `;
    return NextResponse.json({ ok: true, notifications });
  } catch (err) {
    console.error("[api/notifications] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load notifications" }, { status: 500 });
  }
}
