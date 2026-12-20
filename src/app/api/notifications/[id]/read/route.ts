import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    await sql`
      UPDATE user_notifications
      SET is_read = TRUE, read_at = NOW()
      WHERE id = ${id} AND user_id = ${auth.user.userId}
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/notifications/:id/read] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to mark notification read" }, { status: 500 });
  }
}
