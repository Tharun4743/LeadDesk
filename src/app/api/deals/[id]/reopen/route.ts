import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { reason?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const reason = (body.reason || "").trim().slice(0, 500);
  if (reason.length < 3) {
    return NextResponse.json({ ok: false, error: "Reason is required to reopen a closed deal" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const rows = await sql`SELECT pipeline_id FROM deals WHERE id = ${id} LIMIT 1`;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Deal not found" }, { status: 404 });
    }
    const deal = rows[0] as { pipeline_id: string };
    const firstOpen = await sql`
      SELECT id, probability FROM pipeline_stages
      WHERE pipeline_id = ${deal.pipeline_id} AND is_won = FALSE AND is_lost = FALSE AND is_active = TRUE
      ORDER BY position ASC LIMIT 1
    `;

    const stageId = firstOpen[0]?.id ?? null;
    const prob = firstOpen[0]?.probability ?? 10;

    const updated = await sql`
      UPDATE deals
      SET status = 'open',
          stage_id = COALESCE(${stageId}, stage_id),
          probability = ${prob},
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    await sql`
      INSERT INTO deal_activities (deal_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, 'DEAL_REOPENED', ${`Deal reopened: ${reason}`})
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "DEAL_REOPENED",
      entityType: "deal",
      entityId: id,
      metadata: { reason },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, deal: updated[0] });
  } catch (err) {
    console.error("[api/deals/:id/reopen] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to reopen deal" }, { status: 500 });
  }
}
