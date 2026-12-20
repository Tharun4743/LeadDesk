import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const [users, tgLinks, sessionCount] = await Promise.all([
      sql`
        SELECT id, name, display_name, email, phone, job_title, department, bio, city, country,
               role, account_status, email_verified_at, last_login_at, created_at, updated_at
        FROM users
        WHERE id = ${auth.user.userId}
        LIMIT 1
      `,
      sql`
        SELECT telegram_user_id, telegram_username, status, linked_at
        FROM telegram_account_links
        WHERE user_id = ${auth.user.userId} AND status = 'active'
        LIMIT 1
      `,
      sql`
        SELECT COUNT(*)::int AS count
        FROM sessions
        WHERE user_id = ${auth.user.userId} AND revoked_at IS NULL AND expires_at > NOW()
      `,
    ]);

    if (users.length === 0) {
      return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      profile: users[0],
      telegram: tgLinks[0] ?? null,
      activeSessions: sessionCount[0]?.count ?? 0,
    });
  } catch (err) {
    console.error("[api/profile/me] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE users
      SET display_name = COALESCE(${typeof body.display_name === "string" ? body.display_name.trim().slice(0, 120) : null}, display_name),
          phone = COALESCE(${typeof body.phone === "string" ? body.phone.trim().slice(0, 40) : null}, phone),
          city = COALESCE(${typeof body.city === "string" ? body.city.trim().slice(0, 80) : null}, city),
          country = COALESCE(${typeof body.country === "string" ? body.country.trim().slice(0, 80) : null}, country),
          bio = COALESCE(${typeof body.bio === "string" ? body.bio.trim().slice(0, 1000) : null}, bio),
          updated_at = NOW()
      WHERE id = ${auth.user.userId}
      RETURNING id, name, display_name, email, phone, job_title, department, bio, city, country,
                role, account_status, email_verified_at, created_at, updated_at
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
    console.error("[api/profile/me] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update profile" }, { status: 500 });
  }
}
