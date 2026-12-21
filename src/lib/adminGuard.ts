import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, type UserRole } from "./constants";
import { hashToken, verifySessionToken, type SessionPayload } from "./auth";
import { getSql } from "./neon";

export type AuthResult =
  | { ok: true; user: SessionPayload }
  | { ok: false; response: NextResponse };

/**
 * Verifies the session cookie, checks DB session revocation, and enforces RBAC roles.
 */
export async function requireAuth(allowedRoles?: UserRole[]): Promise<AuthResult> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);

  if (!user || user.purpose === "tracking" || user.sid?.startsWith("track:")) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  // Verify session is not revoked in DB
  if (user.sid) {
    try {
      const sql = getSql();
      const sidHash = hashToken(user.sid);
      const rows = await sql`
        SELECT s.id
        FROM sessions s
        JOIN users u ON s.user_id = u.id
        WHERE s.session_identifier_hash = ${sidHash}
          AND s.user_id = ${user.userId}
          AND s.revoked_at IS NULL
          AND s.expires_at > NOW()
          AND u.is_active = TRUE
          AND u.account_status = 'active'
        LIMIT 1
      `;
      if (rows.length === 0) {
        return {
          ok: false,
          response: NextResponse.json(
            { ok: false, error: "Session expired or revoked" },
            { status: 401 }
          ),
        };
      }
    } catch (err) {
      console.error("[adminGuard] session check failed:", err);
      return {
        ok: false,
        response: NextResponse.json(
          { ok: false, error: "Session verification failed" },
          { status: 500 }
        ),
      };
    }
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Forbidden: insufficient permissions" },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user };
}
