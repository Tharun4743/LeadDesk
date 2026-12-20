import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE customers SET archived = FALSE, archived_at = NULL, updated_at = NOW()
      WHERE id = ${id} RETURNING id
    `;
    if (updated.length === 0) {
      return NextResponse.json({ ok: false, error: "Customer not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: auth.user.userId,
      action: "CUSTOMER_RESTORED",
      entityType: "customer",
      entityId: id,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/customers/:id/restore] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to restore customer" }, { status: 500 });
  }
}
