import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { scheduled_at?: string; notes?: string; assigned_to?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.scheduled_at) {
    return NextResponse.json({ ok: false, error: "scheduled_at is required" }, { status: 400 });
  }

  const scheduledDate = new Date(body.scheduled_at);
  if (Number.isNaN(scheduledDate.getTime())) {
    return NextResponse.json({ ok: false, error: "Invalid scheduled_at date" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const assigneeId = body.assigned_to || auth.user.userId;
    const notes = (body.notes || "").trim().slice(0, 1000);

    const inserted = await sql`
      INSERT INTO follow_ups (lead_id, assigned_to, scheduled_at, notes)
      VALUES (${id}, ${assigneeId}, ${scheduledDate.toISOString()}, ${notes})
      RETURNING *
    `;

    await sql`
      INSERT INTO activities (lead_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, 'FOLLOWUP_SCHEDULED', ${`Follow-up scheduled for ${scheduledDate.toLocaleString()}`})
    `;

    return NextResponse.json({ ok: true, followUp: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/leads/:id/follow-ups] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to schedule follow-up" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { followUpId?: string; status?: "COMPLETED" | "CANCELLED" };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.followUpId || !["COMPLETED", "CANCELLED"].includes(body.status || "")) {
    return NextResponse.json(
      { ok: false, error: "followUpId and valid status required" },
      { status: 400 }
    );
  }

  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE follow_ups
      SET status = ${body.status},
          completed_at = CASE WHEN ${body.status} = 'COMPLETED' THEN NOW() ELSE completed_at END
      WHERE id = ${body.followUpId} AND lead_id = ${id}
      RETURNING *
    `;

    if (updated.length === 0) {
      return NextResponse.json({ ok: false, error: "Follow-up not found" }, { status: 404 });
    }

    await sql`
      INSERT INTO activities (lead_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, 'FOLLOWUP_UPDATED', ${`Follow-up marked as ${body.status}`})
    `;

    return NextResponse.json({ ok: true, followUp: updated[0] });
  } catch (err) {
    console.error("[api/leads/:id/follow-ups] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update follow-up" }, { status: 500 });
  }
}
