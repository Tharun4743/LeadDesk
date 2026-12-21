import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/adminGuard";
import { getSql } from "@/lib/neon";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const sql = getSql();
  const updated = await sql`
    UPDATE users
    SET is_active = TRUE, account_status = 'active', updated_at = NOW()
    WHERE id = ${id}
    RETURNING id, name, email, role, is_active
  `;

  if (updated.length === 0) {
    return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
  }

  await recordAuditLog({
    userId: auth.user.userId,
    action: "USER_APPROVED",
    entityType: "user",
    entityId: id,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true, user: updated[0] });
}
