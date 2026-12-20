import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { hashPassword } from "@/lib/auth";

/**
 * POST /api/auth/setup
 * Bootstraps the first super_admin user ONLY when the users table is empty.
 */
export async function POST(request: Request) {
  let body: { name?: string; email?: string; password?: string } = {};
  try {
    body = await request.json();
  } catch {
    // Allow empty body if env vars are set
  }

  const name = (body.name || "Super Admin").trim();
  const email = (body.email || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = body.password || process.env.ADMIN_PASSWORD || "";

  if (!email || password.length < 8) {
    return NextResponse.json(
      { ok: false, error: "Valid email and password (min 8 chars) required" },
      { status: 400 }
    );
  }

  try {
    const sql = getSql();
    const existing = await sql`SELECT COUNT(*)::int AS count FROM users`;
    if ((existing[0]?.count ?? 0) > 0) {
      return NextResponse.json(
        { ok: false, error: "Setup already completed" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const inserted = await sql`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (${name}, ${email}, ${passwordHash}, 'super_admin')
      RETURNING id, name, email, role, created_at
    `;

    return NextResponse.json({ ok: true, user: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/auth/setup] error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to initialize admin user" },
      { status: 500 }
    );
  }
}
