import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const templates = await sql`
      SELECT * FROM notification_templates ORDER BY is_system DESC, created_at ASC
    `;
    return NextResponse.json({ ok: true, templates });
  } catch (err) {
    console.error("[api/email-templates] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load templates" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  let body: { template_key?: string; name?: string; subject?: string; body_html?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const key = (body.template_key || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const name = (body.name || "").trim();
  const subject = (body.subject || "").trim();
  const bodyHtml = (body.body_html || "").trim();

  if (!key || !name || !subject || !bodyHtml) {
    return NextResponse.json({ ok: false, error: "All template fields are required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO notification_templates (template_key, name, subject, body_html)
      VALUES (${key}, ${name}, ${subject}, ${bodyHtml})
      RETURNING *
    `;
    return NextResponse.json({ ok: true, template: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/email-templates] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create template" }, { status: 400 });
  }
}
