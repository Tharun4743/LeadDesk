import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";

export async function GET() {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  try {
    const sql = getSql();
    const reports = await sql`SELECT * FROM saved_reports ORDER BY created_at DESC LIMIT 50`;
    return NextResponse.json({ ok: true, reports });
  } catch (err) {
    console.error("[api/reports] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load saved reports" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["super_admin", "admin", "sales_manager"]);
  if (!auth.ok) return auth.response;

  let body: { name?: string; report_type?: string; filters?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = (body.name || "").trim().slice(0, 120);
  const reportType = (body.report_type || "sales").trim().slice(0, 48);
  if (!name) {
    return NextResponse.json({ ok: false, error: "Report name is required" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO saved_reports (name, report_type, filters, created_by)
      VALUES (${name}, ${reportType}, ${JSON.stringify(body.filters ?? {})}::jsonb, ${auth.user.userId})
      RETURNING *
    `;
    return NextResponse.json({ ok: true, report: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/reports] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to save report" }, { status: 500 });
  }
}
