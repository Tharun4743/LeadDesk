import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { lost_reason?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const lostReason = (body.lost_reason || "").trim().slice(0, 500);
  if (lostReason.length < 3) {
    return NextResponse.json({ ok: false, error: "A lost reason is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const rows = await sql`SELECT owner_id, pipeline_id FROM deals WHERE id = ${id} LIMIT 1`;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Deal not found" }, { status: 404 });
    }
    const deal = rows[0] as { owner_id: string | null; pipeline_id: string };
    if (auth.user.role === "sales_executive" && deal.owner_id !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const lostStages = await sql`
      SELECT id FROM pipeline_stages WHERE pipeline_id = ${deal.pipeline_id} AND is_lost = TRUE LIMIT 1
    `;
    const lostStageId = lostStages[0]?.id ?? null;

    const updated = await sql`
      UPDATE deals
      SET status = 'lost',
          probability = 0,
          lost_reason = ${lostReason},
          actual_close_date = CURRENT_DATE,
          stage_id = COALESCE(${lostStageId}, stage_id),
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    await sql`
      INSERT INTO deal_activities (deal_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, 'DEAL_LOST', ${`Deal marked Lost: ${lostReason}`})
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "DEAL_LOST",
      entityType: "deal",
      entityId: id,
      metadata: { lostReason },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, deal: updated[0] });
  } catch (err) {
    console.error("[api/deals/:id/close-lost] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to close deal as lost" }, { status: 500 });
  }
}
