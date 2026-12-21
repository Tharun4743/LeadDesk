import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { stageId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.stageId) {
    return NextResponse.json({ ok: false, error: "stageId is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const [dealRows, stageRows] = await Promise.all([
      sql`SELECT id, stage_id, owner_id FROM deals WHERE id = ${id} LIMIT 1`,
      sql`SELECT id, name, probability, is_won, is_lost FROM pipeline_stages WHERE id = ${body.stageId} LIMIT 1`,
    ]);

    if (dealRows.length === 0 || stageRows.length === 0) {
      return NextResponse.json({ ok: false, error: "Deal or stage not found" }, { status: 404 });
    }

    const deal = dealRows[0] as { id: string; stage_id: string; owner_id: string | null };
    if (auth.user.role === "sales_executive" && deal.owner_id !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const stage = stageRows[0] as {
      id: string;
      name: string;
      probability: number;
      is_won: boolean;
      is_lost: boolean;
    };

    const newStatus = stage.is_won ? "won" : stage.is_lost ? "lost" : "open";

    const updated = await sql`
      UPDATE deals
      SET stage_id = ${stage.id},
          probability = ${stage.probability},
          status = ${newStatus},
          actual_close_date = CASE WHEN ${stage.is_won || stage.is_lost} THEN CURRENT_DATE ELSE actual_close_date END,
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    await sql`
      INSERT INTO deal_stage_history (deal_id, from_stage_id, to_stage_id, changed_by)
      VALUES (${id}, ${deal.stage_id}, ${stage.id}, ${auth.user.userId})
    `;

    await sql`
      INSERT INTO deal_activities (deal_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, 'STAGE_CHANGED', ${`Moved to stage "${stage.name}"`})
    `;

    return NextResponse.json({ ok: true, deal: updated[0] });
  } catch (err) {
    console.error("[api/deals/:id/move-stage] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to move deal stage" }, { status: 500 });
  }
}
