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
    const targetRows = await sql`SELECT id, role, is_active FROM users WHERE id = ${id} LIMIT 1`;
    if (targetRows.length === 0) {
      return NextResponse.json({ ok: false, error: "Employee not found" }, { status: 404 });
    }
    const target = targetRows[0] as { id: string; role: string; is_active: boolean };

    if (target.role === "super_admin") {
      if (auth.user.role !== "super_admin") {
        return NextResponse.json({ ok: false, error: "Admin cannot deactivate Super Admin" }, { status: 403 });
      }
      const activeSupers = await sql`
        SELECT COUNT(*)::int AS count FROM users WHERE role = 'super_admin' AND is_active = TRUE
      `;
      if ((activeSupers[0]?.count ?? 0) <= 1 && target.is_active) {
        return NextResponse.json(
          { ok: false, error: "Cannot deactivate the last active Super Admin" },
          { status: 400 }
        );
      }
    }

    await sql`
      UPDATE users SET is_active = FALSE, account_status = 'disabled', updated_at = NOW()
      WHERE id = ${id}
    `;
    await sql`UPDATE sessions SET revoked_at = NOW() WHERE user_id = ${id} AND revoked_at IS NULL`;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "EMPLOYEE_DEACTIVATED",
      entityType: "user",
      entityId: id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/employees/:id/deactivate] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to deactivate employee" }, { status: 500 });
  }
}
