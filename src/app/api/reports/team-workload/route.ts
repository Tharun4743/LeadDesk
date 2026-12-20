import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const [workload, unassigned] = await Promise.all([
      sql`
        SELECT u.id, u.name, u.role,
          (SELECT COUNT(*)::int FROM leads l WHERE l.assigned_to = u.id AND l.archived = FALSE AND l.status NOT IN ('CONVERTED','LOST','SPAM')) AS active_leads,
          (SELECT COUNT(*)::int FROM deals d WHERE d.owner_id = u.id AND d.archived = FALSE AND d.status = 'open') AS open_deals,
          (SELECT COUNT(*)::int FROM follow_ups f WHERE f.assigned_to = u.id AND f.status = 'PENDING') AS pending_follow_ups
        FROM users u
        WHERE u.is_active = TRUE
        ORDER BY active_leads DESC
      `,
      sql`
        SELECT
          (SELECT COUNT(*)::int FROM leads WHERE assigned_to IS NULL AND archived = FALSE) AS unassigned_leads,
          (SELECT COUNT(*)::int FROM deals WHERE owner_id IS NULL AND archived = FALSE AND status = 'open') AS unassigned_deals
      `,
    ]);

    return NextResponse.json({
      ok: true,
      workload,
      unassigned: unassigned[0],
    });
  } catch (err) {
    console.error("[api/reports/team-workload] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load team workload" }, { status: 500 });
  }
}
