import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { hashToken, verifySessionToken } from "@/lib/auth";
import { getSql } from "@/lib/neon";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);

  if (user?.sid) {
    try {
      const sql = getSql();
      await sql`
        UPDATE sessions
        SET revoked_at = NOW()
        WHERE session_identifier_hash = ${hashToken(user.sid)}
      `;
      await recordAuditLog({
        userId: user.userId,
        action: "LOGOUT",
        entityType: "session",
        ipAddress: getClientIp(request),
      });
    } catch (err) {
      console.error("[api/auth/logout] revoke failed:", err);
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
