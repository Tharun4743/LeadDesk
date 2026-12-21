import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { hashToken } from "@/lib/auth";
import { sendBrevoEmail } from "@/lib/brevo";
import { USER_ROLES } from "@/lib/constants";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { checkRateLimitPersistent } from "@/lib/rateLimit";

export async function GET() {
  const auth = await requireAuth(["admin"]);
  if (!auth.ok) return auth.response;

  const limit = await checkRateLimitPersistent(`invite:${auth.user.userId}`, 20);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many invitations sent. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const sql = getSql();
    const invitations = await sql`
      SELECT id, name, email, role, team_id, expires_at, accepted_at, revoked_at, created_at
      FROM employee_invitations
      ORDER BY created_at DESC
      LIMIT 100
    `;
    return NextResponse.json({ ok: true, invitations });
  } catch (err) {
    console.error("[api/employees/invitations] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load invitations" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["admin"]);
  if (!auth.ok) return auth.response;

  const limit = await checkRateLimitPersistent(`invite:${auth.user.userId}`, 20);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many invitations sent. Please try again later." },
      { status: 429 }
    );
  }

  let body: { name?: string; email?: string; role?: string; team_id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = (body.name || "").trim().slice(0, 120);
  const email = (body.email || "").trim().toLowerCase();
  const role = body.role || "sales_executive";

  if (name.length < 2 || !email.includes("@")) {
    return NextResponse.json({ ok: false, error: "Valid name and email are required" }, { status: 400 });
  }
  if (!(USER_ROLES as readonly string[]).includes(role)) {
    return NextResponse.json({ ok: false, error: "Invalid role" }, { status: 400 });
  }
  if (role === "admin" && auth.user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Only Super Admin can invite Super Admin" }, { status: 403 });
  }

  try {
    const sql = getSql();
    const existingUsers = await sql`
      SELECT id FROM users WHERE LOWER(email) = LOWER(${email}) LIMIT 1
    `;
    if (existingUsers.length > 0) {
      return NextResponse.json(
        { ok: false, error: "A user with this email already exists" },
        { status: 409 }
      );
    }

    const rawToken = crypto.randomBytes(24).toString("hex");
    const tokenHash = hashToken(rawToken);

    const inserted = await sql`
      INSERT INTO employee_invitations (name, email, role, team_id, token_hash, expires_at, invited_by)
      VALUES (${name}, ${email}, ${role}, ${body.team_id || null}, ${tokenHash}, NOW() + INTERVAL '48 hours', ${auth.user.userId})
      RETURNING id, name, email, role, expires_at, created_at
    `;

    await sendBrevoEmail({
      toEmail: email,
      toName: name,
      subject: "You are invited to LeadDesk CRM",
      htmlContent: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:20px;">
          <h2>Welcome to LeadDesk</h2>
          <p>Hi ${name},</p>
          <p>You have been invited to join LeadDesk as <strong>${role}</strong>.</p>
          <p>Use this invitation token to accept your invite (valid for 48 hours):</p>
          <p style="font-family:monospace;font-size:14px;background:#f4f4f5;padding:10px;border-radius:6px;">${rawToken}</p>
        </div>
      `,
    });

    await recordAuditLog({
      userId: auth.user.userId,
      action: "EMPLOYEE_INVITED",
      entityType: "invitation",
      entityId: String(inserted[0].id),
      metadata: { email, role },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, invitation: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/employees/invitations] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create invitation" }, { status: 500 });
  }
}
