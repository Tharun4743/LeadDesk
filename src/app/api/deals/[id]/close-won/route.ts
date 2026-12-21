import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { finalAmount?: number; actualCloseDate?: string } = {};
  try {
    body = await request.json();
  } catch {
    // allow empty body
  }

  try {
    const sql = getSql();
    const rows = await sql`SELECT * FROM deals WHERE id = ${id} LIMIT 1`;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Deal not found" }, { status: 404 });
    }
    const deal = rows[0] as { amount: number; owner_id: string | null; pipeline_id: string };
    if (auth.user.role === "sales_executive" && deal.owner_id !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const wonStages = await sql`
      SELECT id FROM pipeline_stages WHERE pipeline_id = ${deal.pipeline_id} AND is_won = TRUE LIMIT 1
    `;
    const wonStageId = wonStages[0]?.id ?? null;

    const finalAmount = typeof body.finalAmount === "number" ? Math.max(0, body.finalAmount) : deal.amount;
    const closeDate = body.actualCloseDate || new Date().toISOString().slice(0, 10);

    const updated = await sql`
      UPDATE deals
      SET status = 'won',
          probability = 100,
          amount = ${finalAmount},
          actual_close_date = ${closeDate}::date,
          stage_id = COALESCE(${wonStageId}, stage_id),
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    await sql`
      INSERT INTO deal_activities (deal_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, 'DEAL_WON', ${`Deal marked Won with amount ${finalAmount}`})
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "DEAL_WON",
      entityType: "deal",
      entityId: id,
      metadata: { finalAmount, closeDate },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, deal: updated[0] });
  } catch (err) {
    console.error("[api/deals/:id/close-won] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to close deal as won" }, { status: 500 });
  }
}
