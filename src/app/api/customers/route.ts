import { NextResponse } from "next/server";
import { getSql } from "@/lib/neon";
import { requireAuth } from "@/lib/adminGuard";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function GET(request: Request) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const type = (searchParams.get("type") || "").trim();
  const status = (searchParams.get("status") || "").trim();
  const archived = searchParams.get("archived") === "true";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));
  const offset = (page - 1) * limit;

  try {
    const sql = getSql();
    const isSalesExec = auth.user.role === "sales_executive";
    const searchPattern = q ? `%${q}%` : null;

    const customers = await sql`
      SELECT c.*, comp.name AS company_name, u.name AS assigned_to_name
      FROM customers c
      LEFT JOIN companies comp ON c.company_id = comp.id
      LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.archived = ${archived}
        AND (${!isSalesExec} OR c.assigned_to = ${auth.user.userId})
        AND (${searchPattern === null} OR (
          c.customer_name ILIKE ${searchPattern}
          OR c.email ILIKE ${searchPattern}
          OR c.phone ILIKE ${searchPattern}
          OR c.customer_number ILIKE ${searchPattern}
        ))
        AND (${type === ""} OR c.customer_type = ${type})
        AND (${status === ""} OR c.status = ${status})
      ORDER BY c.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const countRows = await sql`
      SELECT COUNT(*)::int AS total
      FROM customers c
      WHERE c.archived = ${archived}
        AND (${!isSalesExec} OR c.assigned_to = ${auth.user.userId})
        AND (${searchPattern === null} OR (
          c.customer_name ILIKE ${searchPattern}
          OR c.email ILIKE ${searchPattern}
          OR c.phone ILIKE ${searchPattern}
          OR c.customer_number ILIKE ${searchPattern}
        ))
        AND (${type === ""} OR c.customer_type = ${type})
        AND (${status === ""} OR c.status = ${status})
    `;

    const total = countRows[0]?.total ?? 0;
    return NextResponse.json({
      ok: true,
      customers,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    console.error("[api/customers] GET failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to load customers" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["admin", "sales_manager", "sales_executive"]);
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const customerName = String(body.customer_name || "").trim().slice(0, 120);
  if (customerName.length < 2) {
    return NextResponse.json({ ok: false, error: "Customer name is required" }, { status: 400 });
  }

  const email = String(body.email || "").trim().toLowerCase().slice(0, 255);
  const phone = String(body.phone || "").trim().slice(0, 40);
  const customerType = body.customer_type === "business" ? "business" : "individual";
  const companyId = typeof body.company_id === "string" && body.company_id ? body.company_id : null;
  const industry = String(body.industry || "").trim().slice(0, 120);
  const city = String(body.city || "").trim().slice(0, 80);
  const country = String(body.country || "").trim().slice(0, 80);

  try {
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO customers (
        customer_name, email, phone, customer_type, company_id, industry, city, country, assigned_to
      )
      VALUES (
        ${customerName}, ${email}, ${phone}, ${customerType}, ${companyId}, ${industry}, ${city}, ${country}, ${auth.user.userId}
      )
      RETURNING *
    `;

    await recordAuditLog({
      userId: auth.user.userId,
      action: "CUSTOMER_CREATED",
      entityType: "customer",
      entityId: String(inserted[0].id),
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, customer: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error("[api/customers] POST failed:", err);
    return NextResponse.json({ ok: false, error: "Failed to create customer" }, { status: 500 });
  }
}
