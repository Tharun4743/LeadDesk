import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { name?: string; probability?: number; is_active?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const rows = await sql`SELECT * FROM pipeline_stages WHERE id = ${id} LIMIT 1`;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Stage not found" }, { status: 404 });
    }
    const existing = rows[0] as { name: string; probability: number; is_active: boolean };

    const updated = await sql`
      UPDATE pipeline_stages
      SET name = ${typeof body.name === "string" ? body.name.trim() : existing.name},
          probability = ${typeof body.probability === "number" ? Math.min(100, Math.max(0, body.probability)) : existing.probability},
          is_active = ${typeof body.is_active === "boolean" ? body.is_active : existing.is_active}
      WHERE id = ${id}
      RETURNING *
    `;
    return NextResponse.json({ ok: true, stage: updated[0] });
  } catch (err) {
    console.error("[api/pipeline-stages/:id] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update stage" }, { status: 500 });
  }
}
