import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";

export async function GET() {
  try {
    const sql = getSql();
    const rows = await sql`SELECT COUNT(*)::int AS count FROM users`;
    const needsSetup = (rows[0]?.count ?? 0) === 0;
    return NextResponse.json({ ok: true, needsSetup });
  } catch (err) {
    console.error("[api/auth/setup-status] error:", err);
    return NextResponse.json({ ok: false, needsSetup: false }, { status: 500 });
  }
}
