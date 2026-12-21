import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { hashPassword, validatePasswordStrength } from "@/lib/auth";
import { getSecuritySettings } from "@/lib/securitySettings";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/audit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = await checkRateLimitPersistent(`signup:${ip}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many sign-up attempts. Please try again later." },
      { status: 429 }
    );
  }

  let body: { name?: unknown; email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json({ ok: false, error: "Name must be between 2 and 100 characters" }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Valid email address is required" }, { status: 400 });
  }

  const secSettings = await getSecuritySettings();
  const strengthErr = validatePasswordStrength(password, secSettings.min_password_length);
  if (strengthErr) {
    return NextResponse.json({ ok: false, error: strengthErr }, { status: 400 });
  }

  try {
    const sql = getSql();
    const existing = await sql`
      SELECT id FROM users WHERE LOWER(email) = LOWER(${email}) LIMIT 1
    `;
    if (existing.length > 0) {
      return NextResponse.json(
        { ok: false, error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    await sql`
      INSERT INTO users (name, email, password_hash, role, is_active)
      VALUES (${name}, ${email}, ${passwordHash}, 'sales_executive', FALSE)
    `;

    return NextResponse.json({
      ok: true,
      message: "Account created! An administrator must approve your account before you can sign in.",
    });
  } catch (err) {
    if (typeof err === "object" && err !== null && "code" in err && (err as { code?: string }).code === "23505") {
      return NextResponse.json(
        { ok: false, error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    console.error("[signup] Error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ ok: false, error: "Unable to create account" }, { status: 500 });
  }
}
