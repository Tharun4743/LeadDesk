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
    const rows = await sql`SELECT * FROM companies WHERE id = ${id} LIMIT 1`;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Company not found" }, { status: 404 });
    }
    const contacts = await sql`
      SELECT id, customer_number, customer_name, email, phone, status
      FROM customers WHERE company_id = ${id} AND archived = FALSE
      ORDER BY created_at DESC
    `;
    return NextResponse.json({ ok: true, company: rows[0], contacts });
  } catch (err) {
    console.error("[api/companies/:id] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load company" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    await sql`UPDATE companies SET archived = TRUE, archived_at = NOW() WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/companies/:id] DELETE failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to archive company" }, { status: 500 });
  }
}
