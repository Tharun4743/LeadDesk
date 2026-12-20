import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const pipelines = await sql`SELECT * FROM pipelines ORDER BY is_default DESC, created_at ASC`;
    const stages = await sql`
      SELECT * FROM pipeline_stages WHERE is_active = TRUE ORDER BY position ASC
    `;
    return NextResponse.json({ ok: true, pipelines, stages });
  } catch (err) {
    console.error("[api/pipelines] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load pipelines" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let body: { name?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = (body.name || "").trim().slice(0, 120);
  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: "Pipeline name is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO pipelines (name) VALUES (${name}) RETURNING *
    `;
    return NextResponse.json({ ok: true, pipeline: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/pipelines] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create pipeline" }, { status: 400 });
  }
}
