import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth(["super_admin"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const rows = await sql`SELECT * FROM security_settings WHERE id = 1 LIMIT 1`;
    return NextResponse.json({ ok: true, settings: rows[0] ?? null });
  } catch (err) {
    console.error("[api/admin/security-settings] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load security settings" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(["super_admin"]);
  if (!auth.ok) return auth.response;

  let body: { min_password_length?: number; session_ttl_hours?: number; max_login_attempts?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE security_settings
      SET min_password_length = GREATEST(8, COALESCE(${body.min_password_length ?? null}, min_password_length)),
          session_ttl_hours = GREATEST(1, COALESCE(${body.session_ttl_hours ?? null}, session_ttl_hours)),
          max_login_attempts = GREATEST(3, COALESCE(${body.max_login_attempts ?? null}, max_login_attempts)),
          updated_at = NOW()
      WHERE id = 1
      RETURNING *
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "SECURITY_SETTINGS_UPDATED",
      entityType: "settings",
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, settings: updated[0] });
  } catch (err) {
    console.error("[api/admin/security-settings] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update security settings" }, { status: 500 });
  }
}
