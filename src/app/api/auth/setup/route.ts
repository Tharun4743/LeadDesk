import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { hashPassword, validatePasswordStrength } from "@/lib/auth";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { getSecuritySettings } from "@/lib/securitySettings";

/**
 * POST /api/auth/setup
 * Bootstraps the first admin user ONLY when the users table is empty.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await checkRateLimitPersistent(`setup:${ip}`, 5);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many setup attempts. Please try again later." },
      { status: 429 }
    );
  }

  let body: { name?: string; email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = (body.name || "Admin").trim().slice(0, 120);
  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Valid email is required" }, { status: 400 });
  }

  const secSettings = await getSecuritySettings();
  const strengthErr = validatePasswordStrength(password, secSettings.min_password_length);
  if (strengthErr) {
    return NextResponse.json({ ok: false, error: strengthErr }, { status: 400 });
  }

  try {
    const sql = getSql();
    const passwordHash = await hashPassword(password);
    const inserted = await sql`
      INSERT INTO users (name, email, password_hash, role)
      SELECT ${name}, ${email}, ${passwordHash}, 'admin'
      WHERE NOT EXISTS (SELECT 1 FROM users)
      RETURNING id, name, email, role, created_at
    `;

    if (inserted.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Setup already completed" },
        { status: 409 }
      );
    }

    await recordAuditLog({
      userId: String(inserted[0].id),
      action: "ADMIN_BOOTSTRAPPED",
      entityType: "user",
      entityId: String(inserted[0].id),
      ipAddress: ip,
    });

    return NextResponse.json({ ok: true, user: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/auth/setup] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to initialize admin user" },
      { status: 500 }
    );
  }
}
