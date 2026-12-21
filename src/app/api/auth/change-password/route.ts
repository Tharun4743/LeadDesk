import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { hashPassword, hashToken, validatePasswordStrength, verifyPassword } from "@/lib/auth";
import { getSecuritySettings } from "@/lib/securitySettings";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const currentPassword = body.currentPassword || "";
  const newPassword = body.newPassword || "";

  const secSettings = await getSecuritySettings();
  const policyError = validatePasswordStrength(newPassword, secSettings.min_password_length);
  if (policyError) {
    return NextResponse.json({ ok: false, error: policyError }, { status: 400 });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT password_hash FROM users WHERE id = ${auth.user.userId} LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
    }

    const valid = await verifyPassword(currentPassword, (rows[0] as { password_hash: string }).password_hash);
    if (!valid) {
      return NextResponse.json({ ok: false, error: "Current password is incorrect" }, { status: 400 });
    }

    const newHash = await hashPassword(newPassword);
    await sql`
      UPDATE users SET password_hash = ${newHash}, updated_at = NOW() WHERE id = ${auth.user.userId}
    `;

    // Revoke all other sessions
    if (auth.user.sid) {
      await sql`
        UPDATE sessions
        SET revoked_at = NOW()
        WHERE user_id = ${auth.user.userId}
          AND session_identifier_hash != ${hashToken(auth.user.sid)}
          AND revoked_at IS NULL
      `;
    }

    await recordAuditLog({
      userId: auth.user.userId,
      action: "PASSWORD_CHANGED",
      entityType: "user",
      entityId: auth.user.userId,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, message: "Password updated and other sessions revoked." });
  } catch (err) {
    console.error("[api/auth/change-password] error:", err);
    return NextResponse.json({ ok: false, error: "Failed to change password" }, { status: 500 });
  }
}
