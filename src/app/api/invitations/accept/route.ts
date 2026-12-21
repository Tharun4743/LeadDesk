import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { hashPassword, hashToken, validatePasswordStrength } from "@/lib/auth";
import { USER_ROLES } from "@/lib/constants";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { getSecuritySettings } from "@/lib/securitySettings";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await checkRateLimitPersistent(`invite_accept:${ip}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Please try again later." },
      { status: 429 }
    );
  }

  let body: { token?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const rawToken = (body.token || "").trim();
  const password = body.password || "";

  if (!rawToken) {
    return NextResponse.json({ ok: false, error: "Invitation token is required" }, { status: 400 });
  }
  const secSettings = await getSecuritySettings();
  const policyErr = validatePasswordStrength(password, secSettings.min_password_length);
  if (policyErr) {
    return NextResponse.json({ ok: false, error: policyErr }, { status: 400 });
  }

  try {
    const sql = getSql();
    const tokenHash = hashToken(rawToken);
    const rows = await sql`
      SELECT * FROM employee_invitations
      WHERE token_hash = ${tokenHash}
        AND accepted_at IS NULL
        AND revoked_at IS NULL
        AND expires_at > NOW()
      LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Invalid, expired, or revoked invitation" }, { status: 400 });
    }

    const inv = rows[0] as { id: string; name: string; email: string; role: string; team_id: string | null };
    if (!(USER_ROLES as readonly string[]).includes(inv.role)) {
      return NextResponse.json({ ok: false, error: "Invalid invitation role" }, { status: 400 });
    }

    const existingUser = await sql`
      SELECT id FROM users WHERE LOWER(email) = LOWER(${inv.email}) LIMIT 1
    `;
    if (existingUser.length > 0) {
      return NextResponse.json({ ok: false, error: "An account with this email already exists" }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    const userRows = await sql`
      INSERT INTO users (name, email, password_hash, role, email_verified_at)
      VALUES (${inv.name}, ${inv.email}, ${passwordHash}, ${inv.role}, NOW())
      RETURNING id, name, email, role
    `;
    const userId = String(userRows[0].id);

    if (inv.team_id) {
      await sql`
        INSERT INTO team_members (team_id, user_id) VALUES (${inv.team_id}, ${userId})
        ON CONFLICT DO NOTHING
      `;
    }

    await sql`UPDATE employee_invitations SET accepted_at = NOW() WHERE id = ${inv.id}`;

    await recordAuditLog({
      userId,
      action: "INVITATION_ACCEPTED",
      entityType: "invitation",
      entityId: inv.id,
      metadata: { role: inv.role },
      ipAddress: ip,
    });

    return NextResponse.json({ ok: true, user: userRows[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/invitations/accept] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to accept invitation" }, { status: 500 });
  }
}
