import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT id, name AS full_name, email, role, account_status, created_at
      FROM users
      WHERE id = ${auth.user.userId}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, profile: rows[0] });
  } catch (err) {
    console.error("[api/auth/profile] GET error:", err);
    return NextResponse.json({ ok: false, error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let body: { full_name?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const fullName = typeof body.full_name === "string" ? body.full_name.trim().slice(0, 120) : "";
  if (fullName.length < 2) {
    return NextResponse.json({ ok: false, error: "Full name must be at least 2 characters" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE users
      SET name = ${fullName}, updated_at = NOW()
      WHERE id = ${auth.user.userId}
      RETURNING id, name AS full_name, email, role, account_status, created_at
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "PROFILE_UPDATED",
      entityType: "user",
      entityId: auth.user.userId,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, profile: updated[0] });
  } catch (err) {
    console.error("[api/auth/profile] PATCH error:", err);
    return NextResponse.json({ ok: false, error: "Failed to update profile" }, { status: 500 });
  }
}
