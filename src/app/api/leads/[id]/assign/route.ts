import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { userId?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const targetUserId = body.userId || null;

  try {
    const sql = getSql();
    let assigneeName = "Unassigned";

    if (targetUserId) {
      const users = await sql`
        SELECT id, name FROM users WHERE id = ${targetUserId} AND is_active = TRUE LIMIT 1
      `;
      if (users.length === 0) {
        return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
      }
      assigneeName = (users[0] as { name: string }).name;
    }

    const updated = await sql`
      UPDATE leads
      SET assigned_to = ${targetUserId}, updated_at = NOW()
      WHERE id = ${id}
      RETURNING id, assigned_to
    `;

    if (updated.length === 0) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }

    await sql`
      INSERT INTO activities (lead_id, user_id, activity_type, description)
      VALUES (${id}, ${auth.user.userId}, 'LEAD_ASSIGNED', ${`Lead assigned to ${assigneeName}`})
    `;

    return NextResponse.json({ ok: true, assignedTo: targetUserId, assigneeName });
  } catch (err) {
    console.error("[api/leads/:id/assign] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to assign lead" }, { status: 500 });
  }
}
