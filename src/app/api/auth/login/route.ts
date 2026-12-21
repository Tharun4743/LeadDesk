import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { verifyPassword, signSessionToken, hashToken } from "@/lib/auth";
import { SESSION_COOKIE_NAME, type UserRole } from "@/lib/constants";
import { checkRateLimitPersistent } from "@/lib/rateLimit";
import { getSecuritySettings } from "@/lib/securitySettings";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const secSettings = await getSecuritySettings();
  const limit = await checkRateLimitPersistent(`login:${ip}`, secSettings.max_login_attempts);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many login attempts. Please try again later." },
      { status: 429 }
    );
  }

  let body: { email?: string; password?: string; rememberMe?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const rememberMe = Boolean(body.rememberMe);

  if (!email || !password) {
    return NextResponse.json(
      { ok: false, error: "Email and password are required" },
      { status: 400 }
    );
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT id, name, email, password_hash, role, is_active, account_status
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const user = rows[0] as {
      id: string;
      name: string;
      email: string;
      password_hash: string;
      role: UserRole;
      is_active: boolean;
      account_status: string;
    };

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      await recordAuditLog({
        userId: user.id,
        action: "LOGIN_FAILED",
        entityType: "user",
        entityId: user.id,
        ipAddress: ip,
      });
      return NextResponse.json(
        { ok: false, error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!user.is_active || user.account_status !== "active") {
      return NextResponse.json(
        { ok: false, error: "Account is disabled. Contact an administrator." },
        { status: 403 }
      );
    }

    const sid = crypto.randomBytes(32).toString("hex");
    const sidHash = hashToken(sid);
    const defaultTtlSeconds = secSettings.session_ttl_hours * 3600;
    const maxAge = rememberMe ? 60 * 60 * 24 * 30 : defaultTtlSeconds;
    const expiresAt = new Date(Date.now() + maxAge * 1000).toISOString();

    await sql`
      INSERT INTO sessions (user_id, session_identifier_hash, expires_at)
      VALUES (${user.id}, ${sidHash}, ${expiresAt})
    `;

    await recordAuditLog({
      userId: user.id,
      action: "LOGIN_SUCCESS",
      entityType: "session",
      ipAddress: ip,
      metadata: { rememberMe },
    });

    const token = signSessionToken(
      {
        sid,
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      rememberMe,
      rememberMe ? undefined : defaultTtlSeconds
    );

    const response = NextResponse.json({
      ok: true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge,
    });

    return response;
  } catch (err) {
    console.error("[api/auth/login] error:", err);
    return NextResponse.json(
      { ok: false, error: "Authentication service error" },
      { status: 500 }
    );
  }
}
