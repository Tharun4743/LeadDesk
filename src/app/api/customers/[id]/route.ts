import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT c.*, comp.name AS company_name, u.name AS assigned_to_name
      FROM customers c
      LEFT JOIN companies comp ON c.company_id = comp.id
      LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.id = ${id}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Customer not found" }, { status: 404 });
    }
    const customer = rows[0] as { assigned_to: string | null };
    if (auth.user.role === "sales_executive" && customer.assigned_to !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const [relatedLeads, notes] = await Promise.all([
      sql`SELECT id, lead_number, service, status, created_at FROM leads WHERE converted_customer_id = ${id} ORDER BY created_at DESC`,
      sql`SELECT n.*, u.name AS author_name FROM customer_notes n LEFT JOIN users u ON n.user_id = u.id WHERE n.customer_id = ${id} ORDER BY n.created_at DESC`,
    ]);

    return NextResponse.json({ ok: true, customer, relatedLeads, notes });
  } catch (err) {
    console.error("[api/customers/:id] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load customer" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const sql = getSql();
    const existingRows = await sql`SELECT * FROM customers WHERE id = ${id} LIMIT 1`;
    if (existingRows.length === 0) {
      return NextResponse.json({ ok: false, error: "Customer not found" }, { status: 404 });
    }
    const existing = existingRows[0] as Record<string, unknown>;
    if (auth.user.role === "sales_executive" && existing.assigned_to !== auth.user.userId) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const updated = await sql`
      UPDATE customers
      SET customer_name = ${typeof body.customer_name === "string" ? body.customer_name.trim() : existing.customer_name},
          email = ${typeof body.email === "string" ? body.email.trim().toLowerCase() : existing.email},
          phone = ${typeof body.phone === "string" ? body.phone.trim() : existing.phone},
          status = ${typeof body.status === "string" ? body.status : existing.status},
          industry = ${typeof body.industry === "string" ? body.industry.trim() : existing.industry},
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "CUSTOMER_UPDATED",
      entityType: "customer",
      entityId: id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, customer: updated[0] });
  } catch (err) {
    console.error("[api/customers/:id] PATCH failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to update customer" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAuth(["super_admin", "admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const sql = getSql();
    const updated = await sql`
      UPDATE customers SET archived = TRUE, archived_at = NOW(), updated_at = NOW()
      WHERE id = ${id} RETURNING id
    `;
    if (updated.length === 0) {
      return NextResponse.json({ ok: false, error: "Customer not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: auth.user.userId,
      action: "CUSTOMER_ARCHIVED",
      entityType: "customer",
      entityId: id,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/customers/:id] DELETE failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to archive customer" }, { status: 500 });
  }
}
