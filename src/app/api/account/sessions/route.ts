import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { hashToken } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const currentHash = auth.user.sid ? hashToken(auth.user.sid) : "";
    const sessions = await sql`
      SELECT id, expires_at, created_at,
             (session_identifier_hash = ${currentHash}) AS is_current
      FROM sessions
      WHERE user_id = ${auth.user.userId}
        AND revoked_at IS NULL
        AND expires_at > NOW()
      ORDER BY created_at DESC
    `;
    return NextResponse.json({ ok: true, sessions });
  } catch (err) {
    console.error("[api/account/sessions] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load sessions" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  if (!sessionId) {
    return NextResponse.json({ ok: false, error: "sessionId is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    await sql`
      UPDATE sessions SET revoked_at = NOW()
      WHERE id = ${sessionId} AND user_id = ${auth.user.userId}
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/account/sessions] DELETE failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to revoke session" }, { status: 500 });
  }
}
