import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const fields = await sql`SELECT * FROM custom_field_definitions ORDER BY entity_type, created_at ASC`;
    return NextResponse.json({ ok: true, fields });
  } catch (err) {
    console.error("[api/admin/custom-fields] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load custom fields" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let body: {
    entity_type?: string;
    field_key?: string;
    label?: string;
    field_type?: string;
    is_required?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const entityType = body.entity_type || "";
  const fieldKey = (body.field_key || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const label = (body.label || "").trim();
  const fieldType = body.field_type || "text";

  if (!["lead", "customer", "deal"].includes(entityType) || !fieldKey || !label) {
    return NextResponse.json({ ok: false, error: "Valid entity_type, field_key, and label required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO custom_field_definitions (entity_type, field_key, label, field_type, is_required)
      VALUES (${entityType}, ${fieldKey}, ${label}, ${fieldType}, ${Boolean(body.is_required)})
      RETURNING *
    `;
    return NextResponse.json({ ok: true, field: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/custom-fields] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create custom field" }, { status: 400 });
  }
}
