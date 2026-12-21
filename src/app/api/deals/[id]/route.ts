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
    const rows = await sql`
      SELECT d.*, c.customer_name, comp.name AS company_name, ps.name AS stage_name, u.name AS owner_name
      FROM deals d
      LEFT JOIN customers c ON d.customer_id = c.id
      LEFT JOIN companies comp ON d.company_id = comp.id
      LEFT JOIN pipeline_stages ps ON d.stage_id = ps.id
      LEFT JOIN users u ON d.owner_id = u.id
      WHERE d.id = ${id} LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Deal not found" }, { status: 404 });
    }
    const deal = rows[0] as { owner_id: string | null };
    if (auth.user.role === "sales_executive" && deal.owner_id !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const activities = await sql`
      SELECT da.*, u.name AS user_name
      FROM deal_activities da
      LEFT JOIN users u ON da.user_id = u.id
      WHERE da.deal_id = ${id}
      ORDER BY da.created_at DESC
    `;

    return NextResponse.json({ ok: true, deal, activities });
  } catch (err) {
    console.error("[api/deals/:id] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load deal" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const rows = await sql`SELECT * FROM deals WHERE id = ${id} LIMIT 1`;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Deal not found" }, { status: 404 });
    }
    const existing = rows[0] as Record<string, unknown>;
    if (auth.user.role === "sales_executive" && existing.owner_id !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const ALLOWED_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];
    let nextPriority = existing.priority;
    if (body.priority !== undefined) {
      const p = String(body.priority).toUpperCase();
      if (!ALLOWED_PRIORITIES.includes(p)) {
        return NextResponse.json({ ok: false, error: "Invalid priority value" }, { status: 400 });
      }
      nextPriority = p;
    }

    const updated = await sql`
      UPDATE deals
      SET title = ${typeof body.title === "string" ? body.title.trim().slice(0, 160) : existing.title},
          amount = ${typeof body.amount === "number" ? Math.max(0, body.amount) : existing.amount},
          probability = ${typeof body.probability === "number" ? Math.min(100, Math.max(0, body.probability)) : existing.probability},
          priority = ${nextPriority},
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return NextResponse.json({ ok: true, deal: updated[0] });
  } catch (err) {
    console.error("[api/deals/:id] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update deal" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    await sql`UPDATE deals SET archived = TRUE, archived_at = NOW() WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/deals/:id] DELETE failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to archive deal" }, { status: 500 });
  }
}
