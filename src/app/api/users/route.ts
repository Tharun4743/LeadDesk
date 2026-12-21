import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { hashPassword, validatePasswordStrength } from "@/lib/auth";
import { USER_ROLES } from "@/lib/constants";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { getSecuritySettings } from "@/lib/securitySettings";

export async function GET() {
  const auth = await requireAuth(["admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const users = await sql`
      SELECT id, name, email, role, is_active, created_at
      FROM users
      ORDER BY created_at ASC
    `;
    return NextResponse.json({ ok: true, users });
  } catch (err) {
    console.error("[api/users] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load users" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["admin"]);
  if (!auth.ok) return auth.response;

  let body: { name?: string; email?: string; password?: string; role?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = (body.name || "").trim().slice(0, 120);
  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";
  const role = body.role || "sales_executive";

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Valid name and email are required" },
      { status: 400 }
    );
  }
  const secSettings = await getSecuritySettings();
  const strengthErr = validatePasswordStrength(password, secSettings.min_password_length);
  if (strengthErr) {
    return NextResponse.json({ ok: false, error: strengthErr }, { status: 400 });
  }
  if (!(USER_ROLES as readonly string[]).includes(role)) {
    return NextResponse.json({ ok: false, error: "Invalid role" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const passwordHash = await hashPassword(password);
    const inserted = await sql`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (${name}, ${email}, ${passwordHash}, ${role})
      RETURNING id, name, email, role, is_active, created_at
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "USER_CREATED",
      entityType: "user",
      entityId: String(inserted[0].id),
      metadata: { email, role },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, user: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/users] POST failed:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to create user (email may already exist)" },
      { status: 400 }
    );
  }
}
