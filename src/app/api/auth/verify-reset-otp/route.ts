import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/audit";

export async function POST(request: Request) {
  const limit = await checkRateLimitPersistent(`verify_reset_otp:${getClientIp(request)}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many verification attempts. Please try again later." },
      { status: 429 }
    );
  }
  let body: { email?: string; code?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";

  if (!email || !code) {
    return NextResponse.json({ ok: false, error: "Email and 6-digit code are required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const tokenHash = crypto.createHash("sha256").update(code).digest("hex");

    const rows = await sql`
      SELECT prt.id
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
      return NextResponse.json({ ok: false, error: "Invalid or expired reset code" }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/auth/verify-reset-otp] error:", err);
    return NextResponse.json({ ok: false, error: "Failed to verify code" }, { status: 500 });
  }
}
