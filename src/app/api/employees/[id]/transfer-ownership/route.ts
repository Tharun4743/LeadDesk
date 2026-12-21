import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["admin"]);
  if (!auth.ok) return auth.response;

  const { id: fromUserId } = await context.params;
  let body: { toUserId?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const toUserId = body.toUserId || null;

  try {
    const sql = getSql();
    if (toUserId) {
      const targetRows = await sql`
        SELECT id FROM users WHERE id = ${toUserId} AND is_active = TRUE LIMIT 1
      `;
      if (targetRows.length === 0) {
        return NextResponse.json(
          { ok: false, error: "Target user not found or inactive" },
          { status: 400 }
        );
      }
    }

    await sql`UPDATE leads SET assigned_to = ${toUserId}, updated_at = NOW() WHERE assigned_to = ${fromUserId}`;
    await sql`UPDATE customers SET assigned_to = ${toUserId}, updated_at = NOW() WHERE assigned_to = ${fromUserId}`;
    await sql`UPDATE deals SET owner_id = ${toUserId}, updated_at = NOW() WHERE owner_id = ${fromUserId}`;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "OWNERSHIP_TRANSFERRED",
      entityType: "user",
      entityId: fromUserId,
      metadata: { toUserId },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/employees/:id/transfer-ownership] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to transfer ownership" }, { status: 500 });
  }
}
