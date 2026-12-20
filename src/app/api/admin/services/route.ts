import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const services = await sql`SELECT * FROM services_catalog ORDER BY name ASC`;
    return NextResponse.json({ ok: true, services });
  } catch (err) {
    console.error("[api/admin/services] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load services" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let body: { name?: string; category?: string; description?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = (body.name || "").trim().slice(0, 120);
  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: "Service name is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO services_catalog (name, category, description)
      VALUES (${name}, ${(body.category || "General").trim()}, ${(body.description || "").trim()})
      RETURNING *
    `;
    return NextResponse.json({ ok: true, service: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/services] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create service" }, { status: 400 });
  }
}
