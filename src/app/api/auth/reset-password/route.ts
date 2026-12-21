import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { hashOtp, hashPassword, validatePasswordStrength } from "@/lib/auth";
import { getSecuritySettings } from "@/lib/securitySettings";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/audit";

export async function POST(request: Request) {
  const limit = await checkRateLimitPersistent(`reset:${getClientIp(request)}`);
  if (!limit.allowed) {
    return NextResponse.json({ ok: false, error: "Too many attempts. Please try again later." }, { status: 429 });
  }
  let body: { email?: string; code?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  const secSettings = await getSecuritySettings();
  const policyErr = validatePasswordStrength(newPassword, secSettings.min_password_length);
  if (!email || !code || policyErr) {
    return NextResponse.json(
      { ok: false, error: policyErr || "Email, 6-digit code, and strong new password are required" },
      { status: 400 }
    );
  }

  try {
    const sql = getSql();
    const tokenHash = hashOtp(code);

    const rows = await sql`
      SELECT prt.id AS token_id, u.id AS user_id
      FROM password_reset_tokens prt
      JOIN users u ON prt.user_id = u.id
      WHERE u.email = ${email}
        AND prt.token_hash = ${tokenHash}
        AND prt.used = FALSE
        AND prt.expires_at > NOW()
      ORDER BY prt.created_at DESC
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Invalid or expired reset code" },
        { status: 400 }
      );
    }

    const { token_id, user_id } = rows[0] as { token_id: string; user_id: string };
    const passwordHash = await hashPassword(newPassword);

    await sql`
      UPDATE users SET password_hash = ${passwordHash}, updated_at = NOW() WHERE id = ${user_id}
    `;
    await sql`
      UPDATE password_reset_tokens SET used = TRUE, used_at = NOW() WHERE id = ${token_id}
    `;
    await sql`
      UPDATE sessions SET revoked_at = NOW() WHERE user_id = ${user_id} AND revoked_at IS NULL
    `;

    return NextResponse.json({ ok: true, message: "Password updated successfully." });
  } catch (err) {
    console.error("[api/auth/reset-password] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to reset password" },
      { status: 500 }
    );
  }
}
