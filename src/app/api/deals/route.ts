import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function GET(request: Request) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = (searchParams.get("status") || "").trim();
  const stageId = (searchParams.get("stage_id") || "").trim();
  const archived = searchParams.get("archived") === "true";
  const isSalesExec = auth.user.role === "sales_executive";

  try {
    const sql = getSql();
    const deals = await sql`
      SELECT d.*,
             c.customer_name,
             comp.name AS company_name,
             ps.name AS stage_name,
             u.name AS owner_name
      FROM deals d
      LEFT JOIN customers c ON d.customer_id = c.id
      LEFT JOIN companies comp ON d.company_id = comp.id
      LEFT JOIN pipeline_stages ps ON d.stage_id = ps.id
      LEFT JOIN users u ON d.owner_id = u.id
      WHERE d.archived = ${archived}
        AND (${!isSalesExec} OR d.owner_id = ${auth.user.userId})
        AND (${status === ""} OR d.status = ${status})
        AND (${stageId === ""} OR d.stage_id::text = ${stageId})
      ORDER BY d.created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ ok: true, deals });
  } catch (err) {
    console.error("[api/deals] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load deals" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const title = String(body.title || "").trim().slice(0, 160);
  if (title.length < 2) {
    return NextResponse.json({ ok: false, error: "Deal title is required" }, { status: 400 });
  }

  const customerId = typeof body.customer_id === "string" && body.customer_id ? body.customer_id : null;
  const leadId = typeof body.lead_id === "string" && body.lead_id ? body.lead_id : null;
  if (!customerId && !leadId) {
    return NextResponse.json(
      { ok: false, error: "Deal must be associated with a customer or a lead" },
      { status: 400 }
    );
  }

  try {
    const sql = getSql();
    let pipelineId = typeof body.pipeline_id === "string" ? body.pipeline_id : "";
    let stageId = typeof body.stage_id === "string" ? body.stage_id : "";

    if (!pipelineId) {
      const pRows = await sql`SELECT id FROM pipelines ORDER BY is_default DESC, created_at ASC LIMIT 1`;
      if (pRows.length === 0) {
        return NextResponse.json({ ok: false, error: "No pipeline configured" }, { status: 400 });
      }
      pipelineId = String(pRows[0].id);
    }

    let probability = Number(body.probability ?? 10);
    if (!stageId) {
      const sRows = await sql`
        SELECT id, probability FROM pipeline_stages
        WHERE pipeline_id = ${pipelineId} AND is_active = TRUE
        ORDER BY position ASC LIMIT 1
      `;
      if (sRows.length === 0) {
        return NextResponse.json({ ok: false, error: "No pipeline stages configured" }, { status: 400 });
      }
      stageId = String(sRows[0].id);
      if (body.probability === undefined) probability = Number(sRows[0].probability);
    }

    const amount = Math.max(0, Number(body.amount ?? 0));
    const currency = String(body.currency || "INR").slice(0, 12);
    const priority = ["LOW", "MEDIUM", "HIGH", "URGENT"].includes(String(body.priority))
      ? String(body.priority)
      : "MEDIUM";

    let ownerId = auth.user.userId;
    if (auth.user.role === "admin" && typeof body.owner_id === "string" && body.owner_id.trim()) {
      const requestedOwner = body.owner_id.trim();
      const ownerRows = await sql`
        SELECT id FROM users WHERE id = ${requestedOwner} AND is_active = TRUE LIMIT 1
      `;
      if (ownerRows.length === 0) {
        return NextResponse.json({ ok: false, error: "Invalid or inactive deal owner" }, { status: 400 });
      }
      ownerId = requestedOwner;
    }

    const inserted = await sql`
      INSERT INTO deals (
        title, customer_id, company_id, lead_id, pipeline_id, stage_id,
        amount, currency, probability, expected_close_date, owner_id, priority, description, created_by
      )
      VALUES (
        ${title},
        ${customerId},
        ${typeof body.company_id === "string" && body.company_id ? body.company_id : null},
        ${leadId},
        ${pipelineId},
        ${stageId},
        ${amount},
        ${currency},
        ${Math.min(100, Math.max(0, probability))},
        ${typeof body.expected_close_date === "string" && body.expected_close_date ? body.expected_close_date : null},
        ${ownerId},
        ${priority},
        ${String(body.description || "").trim().slice(0, 3000)},
        ${auth.user.userId}
      )
      RETURNING *
    `;

    const dealId = String(inserted[0].id);
    await sql`
      INSERT INTO deal_activities (deal_id, user_id, activity_type, description)
      VALUES (${dealId}, ${auth.user.userId}, 'DEAL_CREATED', ${`Deal "${title}" created`})
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "DEAL_CREATED",
      entityType: "deal",
      entityId: dealId,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, deal: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/deals] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create deal" }, { status: 500 });
  }
}
