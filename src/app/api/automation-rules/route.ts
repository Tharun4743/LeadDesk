import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const rules = await sql`SELECT * FROM automation_rules ORDER BY created_at ASC`;
    return NextResponse.json({ ok: true, rules });
  } catch (err) {
    console.error("[api/automation-rules] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load automation rules" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let body: { id?: string; is_enabled?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.id || typeof body.is_enabled !== "boolean") {
    return NextResponse.json({ ok: false, error: "id and is_enabled are required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE automation_rules SET is_enabled = ${body.is_enabled}
      WHERE id = ${body.id}
      RETURNING *
    `;
    return NextResponse.json({ ok: true, rule: updated[0] });
  } catch (err) {
    console.error("[api/automation-rules] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update rule" }, { status: 500 });
  }
}
