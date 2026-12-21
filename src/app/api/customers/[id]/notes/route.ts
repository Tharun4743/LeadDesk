import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    const notes = await sql`
      SELECT n.*, u.name AS author_name
      FROM customer_notes n
      LEFT JOIN users u ON n.user_id = u.id
      WHERE n.customer_id = ${id}
      ORDER BY n.created_at DESC
    `;
    return NextResponse.json({ ok: true, notes });
  } catch (err) {
    console.error("[api/customers/:id/notes] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load notes" }, { status: 500 });
  }
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { content?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const content = (body.content || "").trim().slice(0, 3000);
  if (!content) {
    return NextResponse.json({ ok: false, error: "Note content is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO customer_notes (customer_id, user_id, content)
      VALUES (${id}, ${auth.user.userId}, ${content})
      RETURNING *
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "CUSTOMER_NOTE_ADDED",
      entityType: "customer",
      entityId: id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, note: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/customers/:id/notes] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to add note" }, { status: 500 });
  }
}
