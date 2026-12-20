import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { isFinalStatus, sendFinalStatusEmail } from "@/lib/finalStatusEmail";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id: leadId } = await context.params;
  let body: {
    tracking_status?: string;
    outcome?: string;
    event_title?: string;
    customer_description?: string;
    internal_description?: string;
    visibility?: "public" | "internal";
    next_action_title?: string;
    next_action_description?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const existing = await sql`
      SELECT tracking_status, lead_number, customer_name, email, service
      FROM leads WHERE id = ${leadId} LIMIT 1
    `;
    if (existing.length === 0) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }
    const leadRow = existing[0] as {
      tracking_status: string;
      lead_number: string;
      customer_name: string;
      email: string;
      service: string;
    };
    const prevStatus = leadRow.tracking_status;

    if (body.tracking_status || body.outcome !== undefined) {
      await sql`
        UPDATE leads
        SET tracking_status = COALESCE(${body.tracking_status ?? null}, tracking_status),
            outcome = COALESCE(${body.outcome ?? null}, outcome),
            updated_at = NOW()
        WHERE id = ${leadId}
      `;
    }

    if (body.event_title) {
      await sql`
        INSERT INTO enquiry_tracking_events (
          lead_id, event_type, event_title, customer_description, internal_description,
          visibility, actor_id, previous_status, new_status
        )
        VALUES (
          ${leadId},
          'TRACKING_UPDATE',
          ${body.event_title.trim().slice(0, 160)},
          ${(body.customer_description || "").trim()},
          ${(body.internal_description || "").trim()},
          ${body.visibility === "internal" ? "internal" : "public"},
          ${auth.user.userId},
          ${prevStatus},
          ${body.tracking_status ?? prevStatus}
        )
      `;
    }

    if (body.next_action_title) {
      await sql`UPDATE enquiry_tracking_next_actions SET status = 'completed' WHERE lead_id = ${leadId} AND status = 'open'`;
      await sql`
        INSERT INTO enquiry_tracking_next_actions (lead_id, action_title, customer_description)
        VALUES (${leadId}, ${body.next_action_title.trim()}, ${(body.next_action_description || "").trim()})
      `;
    }

    if (isFinalStatus(body.tracking_status) && body.tracking_status !== prevStatus) {
      await sendFinalStatusEmail({
        leadId,
        referenceId: leadRow.lead_number,
        customerName: leadRow.customer_name,
        customerEmail: leadRow.email,
        serviceName: leadRow.service,
        finalStatus: body.tracking_status,
        customerVisibleReason: body.customer_description,
        actorUserId: auth.user.userId,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/leads/:id/tracking] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update tracking" }, { status: 500 });
  }
}
