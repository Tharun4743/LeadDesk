import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const employees = await sql`
      SELECT u.id, u.name, u.role,
        (SELECT COUNT(*)::int FROM leads l WHERE l.assigned_to = u.id AND l.archived = FALSE) AS leads_assigned,
        (SELECT COUNT(*)::int FROM leads l WHERE l.assigned_to = u.id AND l.archived = FALSE AND l.status = 'CONVERTED') AS leads_converted,
        (SELECT COUNT(*)::int FROM deals d WHERE d.owner_id = u.id AND d.archived = FALSE AND d.status = 'won') AS deals_won,
        (SELECT COALESCE(SUM(d.amount), 0)::float FROM deals d WHERE d.owner_id = u.id AND d.archived = FALSE AND d.status = 'won') AS won_revenue,
        (SELECT COUNT(*)::int FROM follow_ups f WHERE f.assigned_to = u.id AND f.status = 'COMPLETED') AS followups_completed
      FROM users u
      WHERE u.is_active = TRUE
      ORDER BY won_revenue DESC
    `;
    return NextResponse.json({ ok: true, employees });
  } catch (err) {
    console.error("[api/analytics/employees] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load employee analytics" }, { status: 500 });
  }
}
