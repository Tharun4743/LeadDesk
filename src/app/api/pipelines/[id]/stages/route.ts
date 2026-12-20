import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    const stages = await sql`
      SELECT * FROM pipeline_stages WHERE pipeline_id = ${id} ORDER BY position ASC
    `;
    return NextResponse.json({ ok: true, stages });
  } catch (err) {
    console.error("[api/pipelines/:id/stages] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load stages" }, { status: 500 });
  }
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: { name?: string; probability?: number; position?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = (body.name || "").trim().slice(0, 80);
  const probability = Math.min(100, Math.max(0, Number(body.probability ?? 10)));
  const position = Number(body.position ?? 99);

  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: "Stage name is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO pipeline_stages (pipeline_id, name, position, probability)
      VALUES (${id}, ${name}, ${position}, ${probability})
      RETURNING *
    `;
    return NextResponse.json({ ok: true, stage: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/pipelines/:id/stages] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create stage" }, { status: 500 });
  }
}
