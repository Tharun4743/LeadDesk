import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    await sql`
      UPDATE sessions
      SET revoked_at = NOW()
      WHERE user_id = ${auth.user.userId} AND revoked_at IS NULL
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "LOGOUT_ALL_DEVICES",
      entityType: "session",
      ipAddress: getClientIp(request),
    });

    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (err) {
    console.error("[api/auth/logout-all] error:", err);
    return NextResponse.json({ ok: false, error: "Failed to revoke sessions" }, { status: 500 });
  }
}
