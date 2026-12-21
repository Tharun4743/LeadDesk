import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { hashOtp } from "@/lib/auth";
import { sendBrevoEmail } from "@/lib/brevo";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/audit";

export async function POST(request: Request) {
  const limit = await checkRateLimitPersistent(`forgot:${getClientIp(request)}`);
  if (!limit.allowed) {
    return NextResponse.json({ ok: false, error: "Too many requests. Please try again later." }, { status: 429 });
  }
  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Valid email is required" }, { status: 400 });
  }

  const emailLimit = await checkRateLimitPersistent(`forgot_email:${email}`, 3);
  if (!emailLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many reset requests for this email. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const sql = getSql();
    const users = await sql`
      SELECT id, name, email, is_active
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `;

    // Always return ok: true to prevent email enumeration
    if (users.length === 0) {
      return NextResponse.json({
        ok: true,
        message: "If an account exists for that email, a reset code has been sent.",
      });
    }

    const user = users[0] as { id: string; name: string; email: string; is_active: boolean };
    if (!user.is_active) {
      return NextResponse.json({
        ok: true,
        message: "If an account exists for that email, a reset code has been sent.",
      });
    }

    // Generate 6-digit OTP & invalidate prior unused codes for this user
    const code = String(crypto.randomInt(100000, 999999));
    const tokenHash = hashOtp(code);

    await sql`
      UPDATE password_reset_tokens
      SET used = TRUE, used_at = NOW()
      WHERE user_id = ${user.id} AND used = FALSE
    `;

    const inserted = await sql`
      INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
      VALUES (${user.id}, ${tokenHash}, NOW() + INTERVAL '15 minutes')
      RETURNING id
    `;

    const mailRes = await sendBrevoEmail({
      toEmail: user.email,
      toName: user.name,
      subject: "LeadDesk Password Reset Code",
      htmlContent: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:20px;">
          <h2>LeadDesk Password Reset</h2>
          <p>Hi ${user.name},</p>
          <p>Use the following 6-digit code to reset your password. It expires in 15 minutes:</p>
          <p style="font-size:28px;font-weight:bold;letter-spacing:4px;margin:16px 0;">${code}</p>
          <p>If you did not request this, you can safely ignore this email.</p>
        </div>
      `,
    });

    if (!mailRes.ok) {
      if (inserted[0]?.id) {
        await sql`DELETE FROM password_reset_tokens WHERE id = ${inserted[0].id}`;
      }
      console.error("[forgot-password] Brevo send failed:", mailRes.error);
      return NextResponse.json(
        { ok: false, error: "Email service is not configured or failed to send." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, a reset code has been sent.",
    });
  } catch (err) {
    console.error("[api/auth/forgot-password] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to process password reset request" },
      { status: 500 }
    );
  }
}
