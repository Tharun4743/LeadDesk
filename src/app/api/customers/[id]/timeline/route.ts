import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    const events = await sql`
      SELECT a.id, a.action, a.entity_type, a.metadata, a.created_at, u.name AS user_name
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
      WHERE a.entity_type = 'customer' AND a.entity_id = ${id}
      ORDER BY a.created_at DESC
      LIMIT 50
    `;
    return NextResponse.json({ ok: true, timeline: events });
  } catch (err) {
    console.error("[api/customers/:id/timeline] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load timeline" }, { status: 500 });
  }
}
