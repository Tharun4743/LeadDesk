import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const sources = await sql`
      SELECT id, source_name, source_type, is_active, created_at
      FROM lead_sources
      ORDER BY created_at ASC
    `;
    return NextResponse.json({ ok: true, sources });
  } catch (err) {
    console.error("[api/lead-sources] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load lead sources" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let body: { source_name?: string; source_type?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const sourceName = (body.source_name || "").trim().slice(0, 80);
  const sourceType = (body.source_type || "website").trim().slice(0, 40);
  if (sourceName.length < 2) {
    return NextResponse.json({ ok: false, error: "Source name is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO lead_sources (source_name, source_type)
      VALUES (${sourceName}, ${sourceType})
      RETURNING *
    `;
    return NextResponse.json({ ok: true, source: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/lead-sources] POST failed:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to create lead source (may already exist)" },
      { status: 400 }
    );
  }
}
